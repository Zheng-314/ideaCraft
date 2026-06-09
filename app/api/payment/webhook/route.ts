// POST /api/payment/webhook — XorPay 支付回调
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyWebhookSignature } from '@/lib/payment/xorpay';
import { CREDIT_PACKS, PRO_PLAN } from '@/lib/utils/pricing';
import { track } from '@/lib/analytics/track';

export async function POST(request: NextRequest) {
  let data: Record<string, string>;
  try {
    data = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式错误' }, { status: 400 });
  }

  // 验证签名
  if (!verifyWebhookSignature(data)) {
    console.error('[webhook] 签名验证失败');
    return NextResponse.json({ error: '签名无效' }, { status: 403 });
  }

  // XorPay 回调字段（以实际文档为准）
  const { out_trade_no: orderId, total_fee, trade_status } = data;

  // 查找订单
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    console.error('[webhook] 订单不存在:', orderId);
    return NextResponse.json({ error: '订单不存在' }, { status: 404 });
  }

  // 幂等：已处理的订单直接返回
  if (order.status !== 'pending') {
    return NextResponse.json({ message: 'OK' });
  }

  // 支付失败
  if (trade_status !== 'SUCCESS' && trade_status !== '1') {
    await prisma.order.update({
      where: { id: orderId },
      data: { status: 'failed' },
    });
    return NextResponse.json({ message: 'OK' });
  }

  // 校验支付金额是否与订单一致（防止伪造回调）
  const paidFee = Number(total_fee);
  if (paidFee !== order.amount) {
    console.error(`[webhook] 金额不匹配: 订单 ${orderId} 期望 ${order.amount} 实际 ${paidFee}`);
    return NextResponse.json({ error: '金额不匹配' }, { status: 400 });
  }

  // 支付成功，更新用户权益
  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: orderId },
      data: { status: 'paid', paidAt: new Date() },
    });

    if (order.type === 'subscription') {
      // 订阅：设为 Pro，延长 30 天
      const user = await tx.user.findUniqueOrThrow({
        where: { id: order.userId },
        select: { subscriptionEndAt: true },
      });

      const baseDate = user.subscriptionEndAt && user.subscriptionEndAt > new Date()
        ? user.subscriptionEndAt
        : new Date();

      const endDate = new Date(baseDate);
      endDate.setDate(endDate.getDate() + PRO_PLAN.durationDays);

      await tx.user.update({
        where: { id: order.userId },
        data: { plan: 'pro', subscriptionEndAt: endDate },
      });
    } else if (order.type === 'credit_pack') {
      // 次数包：增加 credits
      const pack = CREDIT_PACKS.find(p => p.id === order.productId);
      if (pack) {
        await tx.user.update({
          where: { id: order.userId },
          data: { credits: { increment: pack.credits } },
        });
      }
    }
  });

  track({
    name: 'payment_success',
    props: { orderId, productId: order.productId, amount: total_fee },
    userId: order.userId,
  });

  console.log(`[webhook] 支付成功: ${orderId} (${order.productId})`);
  return NextResponse.json({ message: 'OK' });
}

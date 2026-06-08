// POST /api/payment/create — 创建支付订单
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';
import { createOrder } from '@/lib/payment/xorpay';
import { findProduct } from '@/lib/utils/pricing';
import { track } from '@/lib/analytics/track';

export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { productId?: string; payMethod?: 'wechat' | 'alipay' };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式错误' }, { status: 400 });
  }

  const product = body.productId ? findProduct(body.productId) : null;
  if (!product) {
    return NextResponse.json({ error: '无效的产品 ID' }, { status: 400 });
  }

  // 创建本地订单
  const order = await prisma.order.create({
    data: {
      userId,
      type: product.type,
      amount: product.price,
      productId: product.id,
      status: 'pending',
    },
  });

  try {
    const result = await createOrder({
      body: `IdeaCraft - ${product.label}`,
      totalFee: product.price,
      outTradeNo: order.id,
      payType: body.payMethod ?? 'wechat',
    });

    // 保存第三方订单号
    await prisma.order.update({
      where: { id: order.id },
      data: { payjsOrderId: result.order_id },
    });

    track({
      name: 'payment_initiated',
      props: { productId: product.id, amount: product.price, payMethod: body.payMethod },
      userId,
    });

    return NextResponse.json({
      orderId: order.id,
      payUrl: result.pay_url,
      qrCode: result.code_url ?? result.pay_url,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '支付创建失败';
    console.error('[payment/create]', msg);

    await prisma.order.update({
      where: { id: order.id },
      data: { status: 'failed' },
    });

    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

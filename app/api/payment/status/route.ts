// GET /api/payment/status?orderId=xxx — 查询支付状态
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const orderId = request.nextUrl.searchParams.get('orderId');
  if (!orderId) return NextResponse.json({ error: '缺少 orderId' }, { status: 400 });

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    select: { status: true, type: true, productId: true },
  });

  if (!order) return NextResponse.json({ error: '订单不存在' }, { status: 404 });

  return NextResponse.json(order);
}

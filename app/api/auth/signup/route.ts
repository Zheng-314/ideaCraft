import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { hashPassword, setSessionCookie } from '@/lib/auth';
import { track } from '@/lib/analytics/track';

// 获取客户端真实 IP
function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp;
  }
  return '127.0.0.1';
}

export async function POST(request: NextRequest) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: '请求格式错误' }, { status: 400 });
  }

  const { email, password } = body;

  if (!email || !password) {
    return NextResponse.json({ message: '请输入邮箱和密码' }, { status: 400 });
  }

  if (password.length < 6) {
    return NextResponse.json({ message: '密码至少 6 位' }, { status: 400 });
  }

  // 检查邮箱是否已注册
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ message: '该邮箱已注册' }, { status: 409 });
  }

  const ip = getClientIp(request);

  // 检查同一 IP 今天的注册次数（防止恶意刷注册）
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const ipRegistrationsToday = await prisma.user.count({
    where: {
      ip: ip,
      createdAt: { gte: today },
    },
  });

  if (ipRegistrationsToday >= 3) {
    return NextResponse.json({
      message: '今日注册次数已达上限，请明天再试',
    }, { status: 429 });
  }

  // 创建用户
  const user = await prisma.user.create({
    data: {
      email,
      password: hashPassword(password),
      ip,
    },
  });

  await setSessionCookie(user.id);
  track({ name: 'auth_signup', props: { userId: user.id, ip }, userId: user.id });

  return NextResponse.json({
    success: true,
    user: { id: user.id, email: user.email, subscription: user.plan },
  });
}

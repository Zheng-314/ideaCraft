import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { hashPassword, setSessionCookie } from '@/lib/auth';
import { track } from '@/lib/analytics/track';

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

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ message: '该邮箱已注册' }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      email,
      password: hashPassword(password),
    },
  });

  await setSessionCookie(user.id);
  track({ name: 'auth_signup', props: { userId: user.id }, userId: user.id });

  return NextResponse.json({
    success: true,
    user: { id: user.id, email: user.email, subscription: user.plan },
  });
}

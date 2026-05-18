import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyPassword, setSessionCookie } from '@/lib/auth';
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

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !verifyPassword(password, user.password)) {
    return NextResponse.json({ message: '邮箱或密码错误' }, { status: 401 });
  }

  await setSessionCookie(user.id);
  track({ name: 'auth_login', props: { userId: user.id }, userId: user.id });

  return NextResponse.json({
    success: true,
    user: { id: user.id, email: user.email, subscription: user.plan },
  });
}

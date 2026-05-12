import { NextRequest, NextResponse } from 'next/server';
import { authenticate, setSessionUserId } from '@/lib/server/storage';

export async function POST(request: NextRequest) {
  const { email, password } = await request.json();

  if (!email || !password) {
    return NextResponse.json({ message: '请输入邮箱和密码' }, { status: 400 });
  }

  const user = authenticate(email, password);

  if (user) {
    await setSessionUserId(user.id);
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        subscription: user.subscription,
        trialEnd: user.trialEnd,
      },
    });
  }

  return NextResponse.json({ message: '邮箱或密码错误' }, { status: 401 });
}

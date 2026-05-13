import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const { idea } = await request.json();

  if (!idea || typeof idea !== 'string') {
    return NextResponse.json({ valid: false, reason: '请输入你的产品想法' });
  }

  if (idea.trim().length < 10) {
    return NextResponse.json({ valid: false, reason: '描述太短了，请多说几句——你想解决什么问题？目标用户是谁？' });
  }

  return NextResponse.json({ valid: true });
}
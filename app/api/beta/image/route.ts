import { NextRequest, NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getBetaToolEntitlements } from '@/lib/utils/entitlements';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

async function generateBrandIdentity(idea: string): Promise<{
  brandName: string;
  tagline: string;
  colorPalette: string;
  logoPrompt: string;
  posterPrompt: string;
}> {
  const response = await fetch(DEEPSEEK_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: '你是一位顶级品牌设计师和创意总监，擅长为初创产品打造品牌视觉体系。你的输出要简洁、有记忆点、适合投资人和用户。',
        },
        {
          role: 'user',
          content: `请为以下产品想法生成完整的品牌视觉方案，严格按 JSON 格式输出，不要输出任何其他内容。

产品想法：${idea}

输出格式：
{
  "brandName": "品牌名（英文或中英结合，2-3个词，简洁有力）",
  "tagline": "品牌口号（一句话，中文或英文，10字以内，有记忆点）",
  "colorPalette": "主色调描述（例如：深海蓝 #1A2B4C + 荧光绿 #00FF88，现代科技感）",
  "logoPrompt": "给 AI 图像生成工具的 logo 设计提示词（英文，100字以内，包含：品牌名、核心含义、设计风格、颜色、透明背景）",
  "posterPrompt": "给 AI 图像生成工具的宣传海报提示词（英文，150字以内，包含：品牌名、口号、核心价值主张、视觉风格、配色、排版风格）"
}

只输出 JSON，不要 markdown 代码块。`,
        },
      ],
      max_tokens: 600,
    }),
  });

  if (!response.ok) throw new Error(`DeepSeek API error: ${response.status}`);

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content?.trim() || '';

  try {
    return JSON.parse(text.replace(/```json|```/g, '').trim());
  } catch {
    const words = idea.slice(0, 30).split(/\s+/);
    const name = words.slice(0, 2).join('') || 'IdeaCraft';
    return {
      brandName: name,
      tagline: '让想法照进现实',
      colorPalette: '深空黑 #0A0A0F + 琥珀金 #F5A623，专业沉稳',
      logoPrompt: `Minimal tech logo for "${name}". Clean geometric symbol, dark background, amber accent, modern SaaS startup aesthetic, transparent background.`,
      posterPrompt: `Startup promotional poster for "${name}". Bold headline, clean editorial layout, dark theme with amber accents, investor-ready visual style, product value proposition.`,
    };
  }
}

export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { plan: true } });
  const entitlements = getBetaToolEntitlements(user?.plan as 'free' | 'pro' | undefined);
  if (!entitlements.canUseImage) {
    return NextResponse.json({ error: 'Pro required' }, { status: 403 });
  }

  const body = await request.json();
  const { idea } = body;
  if (!idea || typeof idea !== 'string') {
    return NextResponse.json({ error: 'Invalid idea' }, { status: 400 });
  }

  const result = await generateBrandIdentity(idea.slice(0, 500));
  return NextResponse.json(result);
}

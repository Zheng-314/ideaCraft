import { NextRequest, NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getBetaToolEntitlements } from '@/lib/utils/entitlements';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

interface Slide {
  title: string;
  bullets: string[];
}

interface PptResult {
  title: string;
  mode: 'pitch' | 'explain';
  audience: string;
  positioning: string;
  slides: Slide[];
}

async function generatePptOutline(idea: string, mode: 'pitch' | 'explain'): Promise<PptResult> {
  const isPitch = mode === 'pitch';

  const systemPrompt = isPitch
    ? '你是一位顶级创业融资顾问，曾帮助多家公司完成 Pre-A 到 A 轮融资。你擅长用投资人语言讲清楚产品价值、市场机会和团队执行力。'
    : '你是一位资深产品经理，擅长用清晰的逻辑向用户、合作伙伴和团队成员讲解产品的核心价值和使用方式。';

  const slideStructure = isPitch
    ? `融资路演 PPT（10页）结构：
1. 封面：产品名 + 一句话定位
2. 问题：目标用户的核心痛点（数据支撑）
3. 解决方案：产品如何解决这个问题
4. 产品演示：核心功能与用户流程
5. 市场规模：TAM/SAM/SOM 数据
6. 商业模式：如何赚钱，定价策略
7. 竞争格局：竞品对比，差异化优势
8. 牵引力：当前数据/验证/里程碑
9. 团队：核心成员背景
10. 融资计划：本轮金额、用途、里程碑`
    : `产品讲解 PPT（8页）结构：
1. 封面：产品名 + 核心价值
2. 背景：为什么需要这个产品
3. 目标用户：谁会用，使用场景
4. 核心功能：主要功能模块介绍
5. 使用流程：Step by Step 操作说明
6. 核心优势：与现有方案相比的优势
7. 定价方案：套餐与价格
8. 快速开始：如何立即上手`;

  const response = await fetch(DEEPSEEK_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `请为以下产品想法生成${isPitch ? '融资路演' : '产品讲解'} PPT 大纲，严格按 JSON 格式输出。

产品想法：${idea}

${slideStructure}

输出格式：
{
  "title": "PPT 标题",
  "audience": "目标受众描述",
  "positioning": "一句话产品定位",
  "slides": [
    { "title": "页面标题", "bullets": ["要点1", "要点2", "要点3"] }
  ]
}

要求：每页 3-5 个要点，每个要点简洁有力（15字以内）。数据要具体（可合理估算，标注"预估"）。${isPitch ? '语言要有感染力，突出市场机会和增长潜力。' : '语言要清晰易懂，突出用户价值和操作便利性。'}只输出 JSON，不要 markdown 代码块。`,
        },
      ],
      max_tokens: 1200,
    }),
  });

  if (!response.ok) throw new Error(`DeepSeek API error: ${response.status}`);

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content?.trim() || '';

  try {
    const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
    return { ...parsed, mode };
  } catch {
    return {
      title: isPitch ? '融资路演演示稿' : '产品讲解演示稿',
      mode,
      audience: isPitch ? '早期投资人 / 天使投资人' : '目标用户 / 合作伙伴',
      positioning: '基于 AI 的产品分析工具',
      slides: [
        { title: '产品定位', bullets: ['解决核心用户痛点', '基于 AI 技术驱动', '快速验证产品价值'] },
        { title: '市场机会', bullets: ['目标市场规模可观', '竞争格局尚未固化', '时机窗口正在打开'] },
      ],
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
  if (!entitlements.canUsePpt) {
    return NextResponse.json({ error: 'Pro required' }, { status: 403 });
  }

  const body = await request.json();
  const { idea, mode } = body;

  if (!idea || typeof idea !== 'string') {
    return NextResponse.json({ error: 'Invalid idea' }, { status: 400 });
  }

  const pptMode: 'pitch' | 'explain' = mode === 'explain' ? 'explain' : 'pitch';
  const result = await generatePptOutline(idea.slice(0, 500), pptMode);
  return NextResponse.json(result);
}

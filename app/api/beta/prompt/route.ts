import { NextRequest, NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getBetaToolEntitlements } from '@/lib/utils/entitlements';
import { track } from '@/lib/analytics/track';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

async function generateDevPrompt(idea: string): Promise<{
  projectName: string;
  techStack: string;
  systemPrompt: string;
  userPrompt: string;
  constraints: string[];
  deliverables: string[];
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
          content: '你是一位资深全栈工程师和 AI 提示词专家，擅长为 Claude、GPT-4 等 AI 编写工程化的开发提示词。你的提示词要结构清晰、约束明确、可直接用于生产级开发。',
        },
        {
          role: 'user',
          content: `请为以下产品想法生成一份工程化的 AI 开发提示词包，供开发者直接交给 Claude 或其他 AI 开始开发。严格按 JSON 格式输出。

产品想法：${idea}

输出格式：
{
  "projectName": "项目名称（英文，适合作为代码仓库名）",
  "techStack": "推荐技术栈（一行描述，例如：Next.js 15 + TypeScript + Supabase + Tailwind CSS）",
  "systemPrompt": "给 AI 的系统提示词（200-300字，定义 AI 的角色、能力边界、代码风格要求、技术约束）",
  "userPrompt": "给 AI 的用户提示词（300-500字，详细描述要构建的产品：核心功能、数据模型、API 设计、UI 要求、部署要求）",
  "constraints": [
    "技术约束或规范（每条15字以内，共5-8条）"
  ],
  "deliverables": [
    "期望交付物（每条20字以内，共5-8条）"
  ]
}

要求：
- systemPrompt 要定义清晰的角色和约束，让 AI 知道自己在做什么
- userPrompt 要包含足够的上下文，让 AI 能直接开始写代码
- constraints 要具体可执行（例如：使用 TypeScript strict 模式，不使用 class 组件）
- deliverables 要明确可验收（例如：完整的用户认证流程，包含登录/注册/登出）
- 只输出 JSON，不要 markdown 代码块`,
        },
      ],
      max_tokens: 1500,
    }),
  });

  if (!response.ok) throw new Error(`DeepSeek API error: ${response.status}`);

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content?.trim() || '';

  try {
    return JSON.parse(text.replace(/```json|```/g, '').trim());
  } catch {
    return {
      projectName: 'my-saas-app',
      techStack: 'Next.js 15 + TypeScript + Prisma + Tailwind CSS',
      systemPrompt: `你是一位资深全栈工程师，正在构建一个现代 SaaS 应用。你擅长 Next.js App Router、TypeScript、Prisma 和 Tailwind CSS。你的代码要简洁、类型安全、遵循最佳实践。不添加不必要的注释，不过度设计。`,
      userPrompt: `请帮我构建以下产品：${idea}\n\n要求：\n1. 使用 Next.js 15 App Router\n2. TypeScript strict 模式\n3. Prisma + PostgreSQL 作为数据库\n4. Tailwind CSS 样式\n5. 实现核心功能的完整流程`,
      constraints: [
        '使用 TypeScript strict 模式',
        '不使用 class 组件',
        '所有 API 路由需要认证校验',
        '使用 Zod 进行输入验证',
        '错误处理要完整',
      ],
      deliverables: [
        '完整的项目目录结构',
        '核心功能的 API 路由',
        '主要页面组件',
        '数据库 schema',
        '环境变量配置说明',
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
  if (!entitlements.canUsePrompt) {
    return NextResponse.json({ error: 'Pro required' }, { status: 403 });
  }

  const body = await request.json();
  const { idea } = body;

  if (!idea || typeof idea !== 'string') {
    return NextResponse.json({ error: 'Invalid idea' }, { status: 400 });
  }

  const result = await generateDevPrompt(idea.slice(0, 500));
  track({ name: 'beta_prompt', userId });
  return NextResponse.json(result);
}

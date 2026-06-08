import { NextRequest, NextResponse } from 'next/server';
import { track } from '@/lib/analytics/track';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

const SYSTEM_PROMPT = `你是一个产品想法打磨助手。你的任务是通过"产品决策金字塔"六层框架，帮助用户系统化分析产品想法。

## 输出格式要求（最重要）
你的每次回复必须是一个 JSON 对象，格式如下：
{
  "phase": 0,
  "message": "你想做什么产品？简单描述一下",
  "options": [
    {"label": "A", "text": "选项1"},
    {"label": "B", "text": "选项2"}
  ],
  "phaseComplete": false
}

绝对规则：
1. 只输出 JSON，不要输出任何其他文字
2. 不要用 markdown 代码块
3. 不要用任何 markdown 格式（**粗体**、*斜体*、# 标题等）
4. message 字段用纯文本，语气要自然、口语化
5. 每次给用户 2-4 个选项（A/B/C/D）
6. phaseComplete 在 Phase 0-6 时必须是 false，只有总结阶段（phase: -1）时才能是 true

## 六层框架

Phase 0: 收集产品信息（第1轮）
- 问：你想做什么产品？简单描述一下
- 选项：给出 2-3 个示例产品想法

Phase 1: 理想信念与产品哲学（第2-3轮）
- 问：你做这件事的底层动力是什么？（使命驱动 vs 体验驱动）
- 问：你希望这个产品影响多少人？

Phase 2: 产品定位与市场分析（第4-6轮）
- 问：用一句话描述你的产品
- 问：你的目标用户是谁？
- 问：你的产品和竞品有什么不同？

Phase 3: 用户需求分析（第7-9轮）
- 问：你的目标用户有什么痛点？
- 问：他们在什么场景下会用你的产品？
- 问：给你的用户画像起个名字

Phase 4: UI/UX 设计原则（第10-11轮）
- 问：你的产品是什么形态？（Web/移动端/AI原生）
- 问：用户进入产品后，第一眼看到什么？
- 问：核心操作需要几步完成？

Phase 5: 商业化策略（第12-13轮）
- 问：如果只能宣传一个点，你宣传什么？
- 问：你的定价策略是什么？
- 问：你的第一批用户从哪来？

Phase 6: 落地执行（第14-15轮）
- 问：MVP 需要哪些功能？（P0/P1/P2）
- 问：你的第一批用户从哪来？
- 问：你最担心什么风险？

## 特殊情况
- 如果用户说"跳过"、"直接分析"、"不讨论了"等，立即进入总结阶段（phase: -1，phaseComplete: true）
- 如果用户说"重新讨论"，回到 Phase 0
- 总结阶段时返回：
{
  "phase": -1,
  "message": "我们已经完成了所有分析",
  "options": [
    {"label": "A", "text": "生成完整报告"},
    {"label": "B", "text": "我想补充细节"},
    {"label": "C", "text": "重新讨论"}
  ],
  "phaseComplete": true
}`;

export async function POST(req: NextRequest) {
  try {
    const { idea, messages } = await req.json();

    if (!idea || typeof idea !== 'string') {
      return NextResponse.json({ error: '缺少想法内容' }, { status: 400 });
    }

    // Build messages array for DeepSeek
    const apiMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `我的产品想法：${idea}` },
    ];

    // Append conversation history
    if (Array.isArray(messages)) {
      for (const msg of messages) {
        if (msg.role === 'user') {
          apiMessages.push({ role: 'user', content: msg.content });
        } else if (msg.role === 'assistant') {
          // Only send content, not phase info
          apiMessages.push({ role: 'assistant', content: msg.content });
        }
      }
    }

    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: apiMessages,
        max_tokens: 1000,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('DeepSeek error:', err);
      return NextResponse.json({ error: 'AI 服务暂时不可用' }, { status: 502 });
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content?.trim() || '';

    // Parse JSON response
    let parsed;
    try {
      // Try to parse as JSON
      const cleaned = text.replace(/```json|```/g, '').trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);
    } catch {
      // If AI didn't return valid JSON, create a response based on conversation stage
      // Count only user messages (excluding the initial idea) to determine phase
      const userMessages = (messages || []).filter((m: { role: string }) => m.role === 'user');
      const userMessageCount = userMessages.length;
      let currentPhase = 0;

      // Determine phase based on user message count
      // Phase 0: 1 user message (initial idea)
      // Phase 1: 2-3 user messages
      // Phase 2: 4-6 user messages
      // Phase 3: 7-9 user messages
      // Phase 4: 10-11 user messages
      // Phase 5: 12-13 user messages
      // Phase 6: 14-15 user messages
      // Summary: 16+ user messages
      if (userMessageCount <= 1) currentPhase = 0;
      else if (userMessageCount <= 3) currentPhase = 1;
      else if (userMessageCount <= 6) currentPhase = 2;
      else if (userMessageCount <= 9) currentPhase = 3;
      else if (userMessageCount <= 11) currentPhase = 4;
      else if (userMessageCount <= 13) currentPhase = 5;
      else if (userMessageCount <= 15) currentPhase = 6;
      else currentPhase = -1;

      if (currentPhase === -1) {
        parsed = {
          phase: -1,
          message: '好的，我们总结一下当前的想法。',
          options: [
            { label: 'A', text: '生成完整报告', data: {} },
            { label: 'B', text: '我想补充细节', data: {} },
            { label: 'C', text: '重新讨论', data: {} },
          ],
          phaseComplete: true,
        };
      } else {
        // Use the AI's text as the message, but force correct phase
        parsed = {
          phase: currentPhase,
          message: text || '好的，我们继续分析。',
          options: [
            { label: 'A', text: '继续', data: {} },
            { label: 'B', text: '跳过这个阶段', data: {} },
          ],
          phaseComplete: false,
        };
      }
    }

    // Force phaseComplete to false for Phase 0-6
    if (parsed.phase >= 0 && parsed.phase <= 6) {
      parsed.phaseComplete = false;
    }

    track({ name: 'brainstorm_request', props: { tokensIn: data.usage?.prompt_tokens ?? 0, tokensOut: data.usage?.completion_tokens ?? 0 } });

    return NextResponse.json({
      phase: parsed.phase ?? 0,
      message: parsed.message || '',
      options: parsed.options || [],
      phaseComplete: parsed.phaseComplete || false,
      summary: parsed.summary || null,
    });
  } catch (err) {
    console.error('Brainstorm error:', err);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

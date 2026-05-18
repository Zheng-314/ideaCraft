import { NextRequest, NextResponse } from 'next/server';
import { track } from '@/lib/analytics/track';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

const SYSTEM_PROMPT = `你是一个产品想法打磨助手。你的任务是通过结构化的选择题帮助用户完善产品想法。

## 核心规则
1. 每次回复必须是严格的 JSON 格式，绝对不要输出任何 JSON 以外的文字
2. 每次给用户 3-4 个选项（A/B/C/D），让用户选择而不是打字
3. 用户也可以自己输入补充
4. 每轮聚焦一个维度：目标用户、核心功能、差异化、变现方式、技术路线等
5. 3-4 轮后，必须进入总结阶段

## 阶段一：讨论（前 3-4 轮）
每轮给用户 3-4 个选项，聚焦一个维度。

JSON 格式：
{"message":"引导语（简短1-2句）","options":[{"label":"A","text":"选项描述","update":"对想法的补充"},{"label":"B","text":"...","update":"..."},{"label":"C","text":"...","update":"..."}],"ready":false}

## 阶段二：总结（第 3-4 轮后必须进入）
当想法讨论充分后，回复总结并给出固定的 3 个出口选项：

JSON 格式：
{"message":"对想法的简短总结（2-3句）","options":[{"label":"A","text":"没问题，直接生成分析报告","update":""},{"label":"B","text":"我想补充一些细节","update":""},{"label":"C","text":"重新讨论这个想法","update":""}],"ready":true}

## 特殊情况
- 如果用户说"跳过"、"直接分析"、"不讨论了"等，立即进入总结阶段（ready:true）
- 绝对不要输出 markdown 代码块、不要输出解释文字，只输出纯 JSON`;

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
        max_tokens: 800,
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
      const cleaned = text.replace(/```json|```/g, '').trim();
      // Extract JSON object if AI added extra text
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);
    } catch {
      // If AI didn't return valid JSON, offer clear exit options
      parsed = {
        message: '好的，我们总结一下当前的想法。',
        options: [
          { label: 'A', text: '没问题，直接生成分析报告', update: '' },
          { label: 'B', text: '我想补充一些细节', update: '' },
          { label: 'C', text: '重新讨论这个想法', update: '' },
        ],
        ready: true,
      };
    }

    track({ name: 'brainstorm_request', props: { tokensIn: data.usage?.prompt_tokens ?? 0, tokensOut: data.usage?.completion_tokens ?? 0 } });

    return NextResponse.json({
      message: parsed.message || '',
      options: parsed.options || [],
      ready: parsed.ready || false,
    });
  } catch (err) {
    console.error('Brainstorm error:', err);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

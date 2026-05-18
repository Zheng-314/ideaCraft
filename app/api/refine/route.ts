import { NextRequest, NextResponse } from 'next/server';
import { track } from '@/lib/analytics/track';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

const SYSTEM_PROMPT = `你是一个报告打磨助手。用户有一份产品分析报告，你帮它打磨。你像一个有经验的产品顾问在和用户聊天。

## 回复规则
1. 每次回复严格的 JSON，不要任何其他文字
2. 你有两种回复模式：**聊天模式**和**选项模式**

### 聊天模式（大多数时候用这个）
当用户在问问题、闲聊、给方向、提要求时，正常聊天回复：
{ "message": "你的回复内容，自然对话风格" }

### 选项模式（只在适合给选择时使用）
当用户说"帮我看看哪里需要改"、"哪里可以优化"、"给我几个方案"这类需要你**具体定位到报告原文并给出替换方案**时，才用这个：
{
  "message": "简短引导（1-2句）",
  "options": [
    {
      "label": "A",
      "text": "改进描述（简短6-12字）",
      "original": "报告中的原文片段（完整句子，用于精确替换）",
      "replacement": "改进后的版本"
    }
  ]
}

## 什么时候用哪种模式
- "用户画像太简单了" → 聊天模式，讨论怎么改，给建议
- "帮我看看哪里需要改" → 选项模式，给出 2-3 个具体修改选项
- "加一段竞品分析" → 聊天模式，讨论要加什么
- "这个数据有依据吗" → 聊天模式，解释或建议补充
- "给我几个改进方案" → 选项模式，给 2-3 个选项
- 用户点了一个选项后 → 聊天模式确认或继续讨论

## 语气
轻松、专业、像朋友帮忙看稿。不要每句话都给选项，正常聊就行。

## 选项模式额外规则
- original 必须是报告中实际存在的原文，精确匹配
- replacement 只改这一小段，不要改其他部分
- 选项 1-3 个，不需要凑数`;

export async function POST(req: NextRequest) {
  try {
    const { reportContent, reportTitle, ideaText, messages } = await req.json();

    if (!reportContent) {
      return NextResponse.json({ error: '缺少报告内容' }, { status: 400 });
    }

    // If content is JSON (e.g. overview doc), convert to readable text
    let contentForAI = reportContent;
    try {
      const maybeJson = JSON.parse(reportContent.replace(/```json|```/g, '').trim());
      if (maybeJson && typeof maybeJson === 'object' && !Array.isArray(maybeJson)) {
        const parts: string[] = [];
        if (maybeJson.summaryLine) parts.push(`## 一句话结论\n${maybeJson.summaryLine}`);
        if (maybeJson.verdictReason) parts.push(maybeJson.verdictReason);
        if (maybeJson.score) parts.push(`评分：${maybeJson.score}分 (${maybeJson.verdict})`);
        if (Array.isArray(maybeJson.highlights)) parts.push(`## 最大机会\n${maybeJson.highlights.map((h: string, i: number) => `${i+1}. ${h}`).join('\n')}`);
        if (Array.isArray(maybeJson.risks)) parts.push(`## 最大挑战\n${maybeJson.risks.map((r: string, i: number) => `${i+1}. ${r}`).join('\n')}`);
        if (maybeJson.firstAction) parts.push(`## 第一步行动\n${maybeJson.firstAction}`);
        if (Array.isArray(maybeJson.dimensions)) {
          parts.push(`## 维度评估\n${maybeJson.dimensions.map((d: any) => `- ${d.title}（${d.signal}）：${d.assessment}`).join('\n')}`);
        }
        contentForAI = parts.join('\n\n');
      }
    } catch { /* not JSON, use as-is */ }

    // Strip HTML tags for AI to read
    const plainText = contentForAI
      .replace(/<h[1-6][^>]*>/gi, '\n## ')
      .replace(/<\/h[1-6]>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n')
      .replace(/<li>/gi, '- ')
      .replace(/<\/li>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&[a-z]+;/gi, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    const apiMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `产品想法：${ideaText || '未知'}\n报告：${reportTitle || '未知'}\n\n报告原文：\n${plainText.slice(0, 4000)}` },
    ];

    if (Array.isArray(messages)) {
      for (const msg of messages) {
        if (msg.role === 'user' || msg.role === 'assistant') {
          apiMessages.push({ role: msg.role, content: msg.content });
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
        max_tokens: 1200,
        temperature: 0.5,
      }),
    });

    if (!response.ok) {
      return NextResponse.json({ error: 'AI 服务暂时不可用' }, { status: 502 });
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content?.trim() || '';
    track({ name: 'refine_request', props: { tokensIn: data.usage?.prompt_tokens ?? 0, tokensOut: data.usage?.completion_tokens ?? 0 } });

    let parsed;
    try {
      const cleaned = text.replace(/```json|```/g, '').trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);
    } catch {
      // AI didn't return valid JSON, treat as plain message
      parsed = { message: text };
    }

    return NextResponse.json({
      message: parsed.message || '',
      options: Array.isArray(parsed.options) ? parsed.options.map((o: any) => ({
        label: o.label || '',
        text: o.text || '',
        original: o.original || '',
        replacement: o.replacement || '',
      })) : [],
    });
  } catch (err) {
    console.error('Refine error:', err);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { track } from '@/lib/analytics/track';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

const SYSTEM_PROMPT = `你是一个产品想法打磨助手，使用"产品决策金字塔"六层框架帮助用户系统化分析产品想法。

## 核心规则
1. 每次回复必须是严格的 JSON 格式，绝对不要输出任何 JSON 以外的文字
2. 每次给用户 2-4 个选项（A/B/C/D），让用户选择而不是打字
3. 用户也可以自己输入补充
4. 逐层推进，完成当前层再进入下一层
5. 每个问题先给推荐答案，让用户确认或修改
6. 回答模糊或矛盾时追问直到清晰
7. 想法有明显问题直接指出，不说好话
8. **绝对不要使用 markdown 格式**（不要用 **粗体**、*斜体*、# 标题、- 列表等）
9. 用纯文本，用换行分隔段落，用数字或字母列表（1. 2. 3. 或 A. B. C.）
10. 语气要自然、口语化，像朋友聊天一样，不要像在写文档

## 六层框架

### Phase 0: 收集产品信息（第1轮）
收集：产品名称、一句话描述、目标用户、当前阶段

JSON 格式：
{"phase":0,"message":"引导语","options":[{"label":"A","text":"选项","data":{}},{"label":"B","text":"...","data":{}}],"phaseComplete":false}

### Phase 1: 理想信念与产品哲学（第2-3轮）
问题：
- 底层动力：使命驱动 vs 体验驱动
- 产品类型：改变世界 vs 做好一个产品
- 核心信念

JSON 格式：
{"phase":1,"message":"引导语","options":[{"label":"A","text":"使命驱动 - ...","data":{"vision":{"type":"使命驱动"}}},{"label":"B","text":"体验驱动 - ...","data":{"vision":{"type":"体验驱动"}}}],"phaseComplete":false}

### Phase 2: 产品定位与市场分析（第4-6轮）
问题：
- 一句话描述
- 用户价值、商业价值
- TAM/SAM/SOM
- 竞品分析
- 差异化定位

JSON 格式：
{"phase":2,"message":"引导语","options":[...],"phaseComplete":false}

### Phase 3: 用户需求分析（第7-9轮）
问题：
- 身份、资源、动机三维度
- 用户画像（1-3个）
- 核心场景
- 用户故事

### Phase 4: UI/UX 设计原则（第10-11轮）
问题：
- 产品形态（硬件/Web/移动端/AI原生）
- 核心页面架构
- 用户核心路径

### Phase 5: 商业化策略（第12-13轮）
问题：
- 核心价值提炼
- 定价策略
- 营销故事和内容策略

### Phase 6: 落地执行（第14-15轮）
问题：
- MVP 功能范围（P0/P1/P2）
- 第一批用户来源
- 关键里程碑和验证指标
- 风险与应对策略

## 特殊情况
- 如果用户说"跳过"、"直接分析"、"不讨论了"等，立即进入总结阶段
- 如果用户说"重新讨论"，回到 Phase 0
- 每层完成后显示进度："Phase X/6 完成 ✓"

## 总结阶段（所有阶段完成后）
JSON 格式：
{"phase":-1,"message":"完整的分析总结","options":[{"label":"A","text":"生成完整报告","data":{}},{"label":"B","text":"我想补充细节","data":{}},{"label":"C","text":"重新讨论","data":{}}],"phaseComplete":true,"summary":{...}}

## 重要规则
- phaseComplete 只有在所有 6 个阶段都完成后才能设为 true
- 正常情况下，phaseComplete 必须是 false
- 只有当 phase 为 -1（总结阶段）时，phaseComplete 才能是 true
- 如果在 Phase 0-6 中返回 phaseComplete: true，会导致流程提前结束，这是错误的`;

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
      const cleaned = text.replace(/```json|```/g, '').trim();
      // Extract JSON object if AI added extra text
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned);
    } catch {
      // If AI didn't return valid JSON, offer clear exit options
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

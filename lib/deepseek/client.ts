const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

export async function streamDocContent(
  docId: string,
  idea: string,
  prompt: string,
  onDelta: (delta: string) => void
): Promise<string> {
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
          content: '你是一位资深产品顾问和创业分析师，擅长为创业者和独立开发者提供专业、深度的产品分析。你的分析要具体、有数据支撑、实用可操作。',
        },
        { role: 'user', content: `${prompt}\n\n产品想法：${idea}` },
      ],
      stream: true,
      max_tokens: 1500,
    }),
  });

  if (!response.ok) throw new Error(`DeepSeek API error: ${response.status}`);

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let full = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    for (const line of decoder.decode(value, { stream: true }).split('\n')) {
      if (!line.startsWith('data: ')) continue;
      const data = line.slice(6).trim();
      if (data === '[DONE]') break;
      try {
        const delta = JSON.parse(data).choices?.[0]?.delta?.content || '';
        if (delta) {
          full += delta;
          onDelta(delta);
        }
      } catch (e) { console.error('SSE parse error:', e); }
    }
  }

  return full;
}

export async function validateIdea(idea: string): Promise<{ valid: boolean; reason?: string }> {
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
          content: '你是一个产品分析助手的输入验证器。判断用户输入是否是一个可以分析的产品/创业想法。',
        },
        {
          role: 'user',
          content: `请判断以下输入是否是一个产品或创业想法（不需要完整，但要有基本方向）。\n如果是，回复 JSON: {"valid":true}\n如果不是（比如只是打招呼、随机文字、无意义内容），回复 JSON: {"valid":false,"reason":"一句话说明需要用户补充什么"}\n\n输入：${idea}\n\n只回复 JSON，不要其他内容。`,
        },
      ],
      max_tokens: 80,
    }),
  });

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content?.trim() || '{"valid":true}';
  try {
    return JSON.parse(text.replace(/```json|```/g, '').trim());
  } catch {
    return { valid: true };
  }
}

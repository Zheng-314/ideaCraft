import { NextRequest, NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getBetaToolEntitlements } from '@/lib/utils/entitlements';
import { track } from '@/lib/analytics/track';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

interface BrandResult {
  brandName: string;
  tagline: string;
  colorPalette: string;
  logoPrompt: string;
  posterPrompt: string;
  posterHtml: string;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildPosterHtml(data: { brandName: string; tagline: string; colorPalette: string; idea: string }): string {
  const colors = extractColors(data.colorPalette);
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(data.brandName)} - Brand Poster</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Noto+Sans+SC:wght@400;500;700;900&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{display:flex;align-items:center;justify-content:center;min-height:100vh;background:#0a0a0f;font-family:'Inter','Noto Sans SC',sans-serif;padding:40px}
.poster{width:600px;height:800px;position:relative;overflow:hidden;border-radius:16px;background:#0d0d14;box-shadow:0 40px 80px rgba(0,0,0,.5)}
.poster::before{content:'';position:absolute;top:-100px;right:-100px;width:400px;height:400px;border-radius:50%;background:${colors.primary};opacity:.12;filter:blur(80px)}
.poster::after{content:'';position:absolute;bottom:-80px;left:-80px;width:300px;height:300px;border-radius:50%;background:${colors.secondary};opacity:.08;filter:blur(60px)}
.inner{position:relative;z-index:1;height:100%;display:flex;flex-direction:column;padding:48px}
.top-bar{display:flex;align-items:center;gap:10px;margin-bottom:auto}
.dot{width:8px;height:8px;border-radius:50%;background:${colors.primary}}
.top-label{font-family:monospace;font-size:10px;color:#555;letter-spacing:3px;text-transform:uppercase}
.logo-area{margin-bottom:40px}
.brand-name{font-size:clamp(40px,8vw,64px);font-weight:900;color:#fff;letter-spacing:-2px;line-height:1.1;margin-bottom:12px}
.brand-name .accent{background:linear-gradient(135deg,${colors.primary},${colors.secondary});-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
.tagline{font-size:clamp(16px,2.5vw,22px);color:#888;font-weight:400;line-height:1.5}
.divider{width:48px;height:3px;background:linear-gradient(90deg,${colors.primary},${colors.secondary});border-radius:2px;margin:32px 0}
.desc{font-size:14px;color:#666;line-height:1.7;max-width:420px}
.palette{display:flex;gap:12px;margin-top:auto;padding-top:32px}
.swatch{display:flex;flex-direction:column;align-items:center;gap:6px}
.swatch-color{width:40px;height:40px;border-radius:10px;background:${colors.primary};border:1px solid rgba(255,255,255,.06)}
.swatch-color:nth-child(1){background:${colors.primary}}
.swatch:nth-child(2) .swatch-color{background:${colors.secondary}}
.swatch:nth-child(3) .swatch-color{background:${colors.accent || colors.primary};opacity:.6}
.swatch-label{font-family:monospace;font-size:9px;color:#555;letter-spacing:1px}
.footer{display:flex;justify-content:space-between;align-items:center;padding-top:24px;border-top:1px solid rgba(255,255,255,.05);margin-top:20px}
.footer span{font-family:monospace;font-size:10px;color:#333;letter-spacing:1px}
.grid-line{position:absolute;right:48px;bottom:120px;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;opacity:.15}
.grid-line div{width:24px;height:24px;border:1px solid ${colors.primary};border-radius:4px}
.download-hint{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);font-family:monospace;font-size:11px;color:#444;letter-spacing:1px}
</style>
</head>
<body>
<div class="poster">
  <div class="inner">
    <div class="top-bar">
      <div class="dot"></div>
      <div class="top-label">Brand Identity</div>
    </div>
    <div class="logo-area">
      <div class="brand-name"><span class="accent">${escapeHtml(data.brandName.slice(0, 2))}</span>${escapeHtml(data.brandName.slice(2))}</div>
      <div class="tagline">${escapeHtml(data.tagline)}</div>
    </div>
    <div class="divider"></div>
    <div class="desc">${escapeHtml(data.idea.slice(0, 120))}</div>
    <div class="palette">
      <div class="swatch"><div class="swatch-color"></div><div class="swatch-label">PRIMARY</div></div>
      <div class="swatch"><div class="swatch-color"></div><div class="swatch-label">SECONDARY</div></div>
      <div class="swatch"><div class="swatch-color"></div><div class="swatch-label">ACCENT</div></div>
    </div>
    <div class="footer">
      <span>${escapeHtml(data.brandName.toUpperCase())}</span>
      <span>Powered by IdeaLens</span>
    </div>
  </div>
  <div class="grid-line">${'<div></div>'.repeat(12)}</div>
</div>
<div class="download-hint">截图或右键保存海报</div>
</body>
</html>`;
}

function extractColors(palette: string): { primary: string; secondary: string; accent: string } {
  const hexPattern = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
  const matches = palette.match(hexPattern) || [];
  return {
    primary: matches[0] || '#c4883a',
    secondary: matches[1] || '#e8a84c',
    accent: matches[2] || '#f5c76e',
  };
}

async function generateBrandIdentity(idea: string): Promise<Omit<BrandResult, 'posterHtml'>> {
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

要求：
- colorPalette 必须包含具体的 hex 色值（如 #1A2B4C）
- 至少包含 3 个不同色值
- 只输出 JSON，不要 markdown 代码块`,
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
      colorPalette: '深空黑 #0A0A0F + 琥珀金 #C4883A + 暖金 #E8A84C，专业沉稳',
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
  const posterHtml = buildPosterHtml({ ...result, idea: idea.slice(0, 500) });
  track({ name: 'beta_image', userId });
  return NextResponse.json({ ...result, posterHtml });
}

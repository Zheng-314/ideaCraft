import { NextRequest, NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getBetaToolEntitlements } from '@/lib/utils/entitlements';
import { track } from '@/lib/analytics/track';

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
  html: string;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildHtmlPresentation(data: { title: string; mode: string; audience: string; positioning: string; slides: Slide[] }): string {
  const total = data.slides.length + 1; // +1 for cover

  const contentSlides = data.slides.map((slide, i) => {
    const isData = /\d|%|亿|万|倍|增长/.test(slide.bullets.join(''));
    return `
    <div class="slide" data-i="${i}">
      <div class="slide-inner">
        <div class="slide-idx">${String(i + 1).padStart(2, '0')}</div>
        <h2 class="slide-title">${escapeHtml(slide.title)}</h2>
        <div class="slide-bar"></div>
        <ul class="${isData ? 'bullets data' : 'bullets'}">
          ${slide.bullets.map((b, j) => `<li style="--d:${j * 0.08}s">${escapeHtml(b)}</li>`).join('')}
        </ul>
      </div>
      <div class="slide-footer">
        <span class="slide-tag">${escapeHtml(data.positioning).slice(0, 20)}</span>
        <span class="slide-num">${String(i + 2).padStart(2, '0')} / ${String(total).padStart(2, '0')}</span>
      </div>
    </div>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(data.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Noto+Sans+SC:wght@400;500;600;700;900&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
:root{
  --bg:#08080c;--surface:#111118;--accent:#c4883a;--accent2:#e8a84c;
  --text:#f0f0f0;--text2:#888;--dim:#444;
  --grad1:linear-gradient(135deg,#c4883a 0%,#e8a84c 50%,#f5c76e 100%);
  --grad2:linear-gradient(135deg,#08080c 0%,#12101a 40%,#1a1520 100%);
}
html,body{height:100%;overflow:hidden;background:var(--bg);color:var(--text);font-family:'Inter','Noto Sans SC',-apple-system,sans-serif}
.deck{position:relative;width:100%;height:100vh;perspective:1200px}

/* ─── SLIDE BASE ─── */
.slide{position:absolute;inset:0;opacity:0;transform:translateX(60px) scale(0.96);transition:opacity .5s cubic-bezier(.4,0,.2,1),transform .5s cubic-bezier(.4,0,.2,1);pointer-events:none;display:flex;flex-direction:column;background:var(--grad2)}
.slide.active{opacity:1;transform:translateX(0) scale(1);pointer-events:auto}
.slide.exit-left{opacity:0;transform:translateX(-60px) scale(0.96)}

/* ─── COVER ─── */
.cover{justify-content:center;align-items:center;text-align:center;background:radial-gradient(ellipse 80% 60% at 50% 45%,rgba(196,136,58,.08),transparent 70%),var(--grad2)}
.cover::before{content:'';position:absolute;top:50%;left:50%;width:600px;height:600px;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(196,136,58,.06) 0%,transparent 70%);pointer-events:none}
.cover .brand{font-family:monospace;font-size:11px;letter-spacing:6px;text-transform:uppercase;color:var(--dim);margin-bottom:48px}
.cover h1{font-size:clamp(36px,6vw,72px);font-weight:900;line-height:1.15;letter-spacing:-2px;color:#fff;max-width:900px;padding:0 40px}
.cover h1 em{font-style:normal;background:var(--grad1);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
.cover .tagline{font-size:clamp(14px,1.8vw,20px);color:var(--text2);margin-top:24px;font-weight:400}
.cover .meta-bar{position:absolute;bottom:48px;display:flex;gap:32px;font-size:12px;color:var(--dim);font-family:monospace;letter-spacing:1px}
.cover .meta-bar span::before{content:'';display:inline-block;width:4px;height:4px;border-radius:50%;background:var(--accent);margin-right:10px;vertical-align:middle}

/* ─── CONTENT SLIDES ─── */
.slide-inner{flex:1;display:flex;flex-direction:column;justify-content:center;padding:80px clamp(60px,10vw,140px)}
.slide-idx{font-family:monospace;font-size:12px;color:var(--dim);letter-spacing:3px;margin-bottom:20px}
.slide-title{font-size:clamp(28px,4vw,52px);font-weight:800;line-height:1.2;letter-spacing:-1px;color:#fff;max-width:800px}
.slide-bar{width:48px;height:3px;background:var(--grad1);border-radius:2px;margin:24px 0 32px}
.bullets{list-style:none;max-width:720px}
.bullets li{font-size:clamp(15px,1.6vw,20px);color:#bbb;line-height:1.7;padding:10px 0 10px 0;position:relative;opacity:0;animation:fadeUp .4s ease forwards;animation-delay:calc(.3s + var(--d))}
.bullets li::before{content:'';position:absolute;left:-20px;top:18px;width:6px;height:6px;border-radius:50%;background:var(--accent);opacity:.6}
.bullets.data li{font-size:clamp(17px,1.8vw,24px);color:#e0e0e0;font-weight:500}

/* ─── FOOTER ─── */
.slide-footer{display:flex;justify-content:space-between;align-items:center;padding:0 clamp(40px,6vw,80px) 32px;font-family:monospace;font-size:11px;color:var(--dim);letter-spacing:1px}

/* ─── PROGRESS DOTS ─── */
.dots{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);display:flex;gap:8px;z-index:20}
.dot{width:8px;height:8px;border-radius:50%;background:var(--dim);cursor:pointer;transition:all .3s}
.dot.active{background:var(--accent);width:24px;border-radius:4px}

/* ─── TOP PROGRESS BAR ─── */
.pbar{position:fixed;top:0;left:0;height:2px;background:var(--grad1);z-index:20;transition:width .4s ease}

/* ─── CONTROLS ─── */
.controls{position:fixed;bottom:20px;right:40px;display:flex;gap:8px;z-index:20}
.controls button{width:40px;height:40px;border-radius:50%;border:1px solid #333;background:rgba(255,255,255,.04);color:#666;font-size:16px;cursor:pointer;transition:all .2s;display:flex;align-items:center;justify-content:center}
.controls button:hover{background:rgba(255,255,255,.08);color:#fff;border-color:#555}
.controls button:disabled{opacity:.2;cursor:default}

/* ─── HINT ─── */
.hint{position:fixed;bottom:20px;left:40px;font-family:monospace;font-size:10px;color:#333;letter-spacing:1px;z-index:20}

@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
</style>
</head>
<body>
<div class="pbar" id="pbar"></div>
<div class="deck" id="deck">
  <!-- Cover -->
  <div class="slide cover active" data-i="-1">
    <div class="brand">${data.mode === 'pitch' ? 'INVESTOR DECK' : 'PRODUCT OVERVIEW'}</div>
    <h1>${escapeHtml(data.title).split('').map((c, i) => i < 3 ? `<em>${c}</em>` : c).join('').replace(/<em>([^<]*)<\/em>([^<]*)<em>/g, '<em>$1$2<em>').replace(/<em><em>/g, '<em>')}</h1>
    <div class="tagline">${escapeHtml(data.positioning)}</div>
    <div class="meta-bar">
      <span>${data.mode === 'pitch' ? '融资路演' : '产品讲解'}</span>
      <span>${escapeHtml(data.audience)}</span>
      <span>${total} 页</span>
    </div>
  </div>
  ${contentSlides}
</div>
<div class="dots" id="dots"></div>
<div class="controls">
  <button onclick="go(-1)" id="prev">‹</button>
  <button onclick="go(1)" id="next">›</button>
</div>
<div class="hint">← → 或空格翻页</div>
<script>
const slides=document.querySelectorAll('.slide');
const total=slides.length;
let cur=0;

// Build dots
const dotsEl=document.getElementById('dots');
for(let i=0;i<total;i++){const d=document.createElement('div');d.className='dot'+(i===0?' active':'');d.onclick=()=>jumpTo(i);dotsEl.appendChild(d)}

function jumpTo(n){
  if(n<0||n>=total||n===cur)return;
  const dir=n>cur?1:-1;
  slides[cur].classList.remove('active');
  slides[cur].classList.add(dir>0?'exit-left':'');
  setTimeout(()=>{slides[cur].classList.remove('exit-left')},500);
  cur=n;
  slides[cur].classList.add('active');
  // Replay bullet animations
  slides[cur].querySelectorAll('.bullets li').forEach(li=>{li.style.animation='none';li.offsetHeight;li.style.animation=''});
  update();
}

function go(d){jumpTo(Math.max(0,Math.min(total-1,cur+d)))}
function update(){
  document.getElementById('pbar').style.width=((cur+1)/total*100)+'%';
  document.getElementById('prev').disabled=cur===0;
  document.getElementById('next').disabled=cur===total-1;
  dotsEl.querySelectorAll('.dot').forEach((d,i)=>{d.className='dot'+(i===cur?' active':'')});
}

document.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key===' ')go(1);
  if(e.key==='ArrowLeft')go(-1);
  if(e.key==='Home')jumpTo(0);
  if(e.key==='End')jumpTo(total-1);
});

// Touch support
let tx=0;
document.addEventListener('touchstart',e=>{tx=e.touches[0].clientX});
document.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-tx;if(Math.abs(dx)>50){go(dx<0?1:-1)}});

update();
</script>
</body>
</html>`;
}

async function generatePptOutline(idea: string, mode: 'pitch' | 'explain'): Promise<Omit<PptResult, 'html'>> {
  const isPitch = mode === 'pitch';

  const systemPrompt = isPitch
    ? '你是一位顶级创业融资顾问，曾帮助多家公司完成 Pre-A 到 A 轮融资。你擅长用投资人语言讲清楚产品价值、市场机会和团队执行力。'
    : '你是一位资深产品经理，擅长用清晰的逻辑向用户、合作伙伴和团队成员讲解产品的核心价值和使用方式。';

  const slideStructure = isPitch
    ? `融资路演 PPT（10页）结构：
1. 问题：目标用户的核心痛点（数据支撑）
2. 解决方案：产品如何解决这个问题
3. 产品演示：核心功能与用户流程
4. 市场规模：TAM/SAM/SOM 数据
5. 商业模式：如何赚钱，定价策略
6. 竞争格局：竞品对比，差异化优势
7. 牵引力：当前数据/验证/里程碑
8. 团队：核心成员背景
9. 融资计划：本轮金额、用途、里程碑`
    : `产品讲解 PPT（8页）结构：
1. 背景：为什么需要这个产品
2. 目标用户：谁会用，使用场景
3. 核心功能：主要功能模块介绍
4. 使用流程：Step by Step 操作说明
5. 核心优势：与现有方案相比的优势
6. 定价方案：套餐与价格
7. 快速开始：如何立即上手`;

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
  "title": "PPT 标题（品牌名 + 一句话定位）",
  "audience": "目标受众描述",
  "positioning": "一句话产品定位",
  "slides": [
    { "title": "页面标题", "bullets": ["要点1", "要点2", "要点3"] }
  ]
}

要求：
- 每页 3-5 个要点，每个要点简洁有力（15字以内）
- 数据要具体（可合理估算，标注"预估"）
- ${isPitch ? '语言要有感染力，突出市场机会和增长潜力。标题要有冲击力。' : '语言要清晰易懂，突出用户价值和操作便利性。'}
- 标题要简短有力（10字以内），不要用"背景介绍"这种平庸标题
- 只输出 JSON，不要 markdown 代码块`,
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
      audience: isPitch ? '早期投资人' : '目标用户',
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
  const outline = await generatePptOutline(idea.slice(0, 500), pptMode);
  const html = buildHtmlPresentation(outline);
  track({ name: 'beta_ppt', userId });
  return NextResponse.json({ ...outline, html });
}

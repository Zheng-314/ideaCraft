export interface DecisionCardData {
  score: number;
  verdict: 'GO' | 'MAYBE' | 'NO-GO';
  oneLiner: string;
  targetUser: string;
  marketSignal: string;
  mainRisk: string;
  firstStep: string;
}

export interface DimensionAssessment {
  num: string;
  title: string;
  assessment: string;
  signal: 'positive' | 'neutral' | 'concern';
}

export interface ProductBriefData {
  score: number;
  verdict: 'GO' | 'MAYBE' | 'NO-GO';
  verdictReason: string;
  summaryLine: string;
  dimensions: DimensionAssessment[];
  highlights: string[];
  risks: string[];
  firstAction: string;
}

// ── Signals ───────────────────────────────────────────────────────────────────

function classify(idea: string) {
  const s = idea.toLowerCase();
  return {
    isAI:          s.includes('ai') || s.includes('智能') || s.includes('gpt') || s.includes('大模型'),
    isSaaS:        s.includes('saas') || s.includes('订阅') || s.includes('subscription'),
    isB2B:         s.includes('企业') || s.includes('团队') || s.includes('b2b') || s.includes('销售') || s.includes('crm') || s.includes('客户'),
    isDev:         s.includes('开发') || s.includes('developer') || s.includes('代码') || s.includes('coding') || s.includes('程序'),
    isCreator:     s.includes('设计师') || s.includes('创作') || s.includes('freelancer') || s.includes('独立'),
    isPlatform:    s.includes('平台') || s.includes('社区') || s.includes('community') || s.includes('marketplace'),
    isAutomation:  s.includes('自动') || s.includes('automation') || s.includes('一键') || s.includes('批量'),
    isConsumer:    s.includes('个人') || s.includes('用户') || s.includes('消费者') || s.includes('父母') || s.includes('孩子'),
    isFintech:     s.includes('理财') || s.includes('财务') || s.includes('支付') || s.includes('税'),
    hasPaySignal:  s.includes('付费') || s.includes('订阅') || s.includes('商业') || s.includes('收费') || s.includes('变现'),
    hasRiskSignal: s.includes('平台') || s.includes('全能') || s.includes('所有人') || s.includes('颠覆') || s.includes('取代'),
  };
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

function inferMainRisk(idea: string): string {
  if (idea.includes('ppt') || idea.includes('logo') || idea.includes('海报')) {
    return '生成式工具容易成为一次性使用品，用户留存是核心挑战。';
  }
  if (idea.includes('所有') || idea.includes('一站式') || idea.includes('all')) {
    return '功能范围过宽，MVP 容易失焦，需要强制砍掉 80% 功能才能快速验证。';
  }
  if (idea.includes('平台') || idea.includes('社区')) {
    return '双边平台冷启动难，需要先确定从供给端还是需求端破局，任何一端不足都无法启动。';
  }
  return '用户是否愿意为此付费尚未验证，上线前需要完成至少 5 个付费意向访谈。';
}

// ── Score calculation ─────────────────────────────────────────────────────────

function calcScore(idea: string): number {
  const c = classify(idea);
  let s = 56;
  if (idea.trim().length > 50)  s += 6;
  if (idea.trim().length > 120) s += 4;
  if (c.isAI)         s += 8;
  if (c.isSaaS)       s += 6;
  if (c.isB2B)        s += 7;
  if (c.isAutomation) s += 5;
  if (c.hasPaySignal) s += 6;
  if (c.isB2B && c.isAI) s += 4;
  if (c.hasRiskSignal) s -= 10;
  if (c.isPlatform && !c.isB2B) s -= 6;
  return clamp(s, 35, 94);
}

// ── Dimensions ────────────────────────────────────────────────────────────────

function buildDimensions(idea: string, score: number): DimensionAssessment[] {
  const c = classify(idea);
  const len = idea.trim().length;

  const req: DimensionAssessment = {
    num: '01', title: '需求分析',
    assessment: len > 100
      ? '核心场景描述具体，功能边界相对清晰，可以直接进入用户故事拆解。'
      : len > 50
      ? '方向可行，核心需求基本明确，但功能优先级还需要通过用户访谈来确认。'
      : '需求描述较简短，建议先把"用户最痛的一件事"写清楚再开始设计。',
    signal: len > 100 ? 'positive' : len > 50 ? 'neutral' : 'concern',
  };

  const market: DimensionAssessment = {
    num: '02', title: '市场分析',
    assessment: c.isAI && c.isB2B
      ? 'AI + B2B 赛道增速明显，企业采购预算充足，同类产品已有清晰的付费先例。'
      : c.isAI
      ? 'AI 工具市场热度高，但竞品密集，差异化定位和垂直场景切入是关键。'
      : c.isB2B
      ? 'B2B 市场付费意愿强，决策链路清晰，需尽早识别预算方和采购流程。'
      : c.isFintech
      ? '金融工具用户粘性高，但合规要求也高，需提前评估监管成本。'
      : '市场需求存在，但规模和竞争格局需要用真实数据来验证，不宜过度乐观。',
    signal: (c.isAI && c.isB2B) || c.isB2B ? 'positive' : c.isAI ? 'neutral' : 'neutral',
  };

  const user: DimensionAssessment = {
    num: '03', title: '用户分析',
    assessment: c.isB2B
      ? '目标用户是有明确痛点的企业买家，需要识别 Champion 和最终决策人，销售流程需提前设计。'
      : c.isDev
      ? '开发者对新工具接受度高，社区口碑传播效果好，但也挑剔，产品完成度要求较高。'
      : c.isCreator
      ? '创作者类用户对效率工具付费意愿分化大，需要找到"有收入压力的专业创作者"作为核心群体。'
      : '目标用户需要进一步收窄，"所有人都会用"往往意味着"没有人特别需要"。',
    signal: (c.isB2B || c.isDev) ? 'positive' : c.isCreator ? 'neutral' : 'neutral',
  };

  const tech: DimensionAssessment = {
    num: '04', title: '技术架构',
    assessment: c.isAI
      ? '核心 AI 能力可以基于成熟模型 API 快速实现，工程复杂度主要在产品体验和数据管道层。'
      : c.isPlatform
      ? '平台架构需要从第一天考虑多租户、权限体系和扩展性，技术选型决策影响较大。'
      : 'MVP 技术栈选择空间大，成熟框架可以快速完成核心功能，不存在明显技术瓶颈。',
    signal: 'positive',
  };

  const roadmap: DimensionAssessment = {
    num: '05', title: '实现步骤',
    assessment: score >= 72
      ? '核心路径清晰，6-8 周内可以完成可用 MVP，建议用第一个月专注单一核心功能。'
      : '建议分三阶段推进：先用 2 周做最小原型验证核心假设，再决定是否继续投入。',
    signal: score >= 72 ? 'positive' : 'neutral',
  };

  const risk: DimensionAssessment = {
    num: '06', title: '风险管理',
    assessment: c.hasRiskSignal
      ? '存在明显的范围蔓延风险，需要严格定义 MVP 边界，每个新功能都应该有数据支撑。'
      : c.isPlatform && !c.isB2B
      ? '双边网络效应启动难，冷启动策略需要提前设计，否则容易陷入"有平台没用户"的困境。'
      : '主要风险集中在用户获取和产品留存，建议在 Day 1 就建立核心指标追踪体系。',
    signal: c.hasRiskSignal || (c.isPlatform && !c.isB2B) ? 'concern' : 'neutral',
  };

  const biz: DimensionAssessment = {
    num: '07', title: '商业化分析',
    assessment: c.isSaaS || c.isB2B
      ? '订阅制或按量付费路径清晰，SaaS 模型下 LTV/CAC 比值有机会做到健康水平。'
      : c.isPlatform
      ? '平台抽佣模型依赖双边规模，短期内难以产生收入，需要提前规划现金流。'
      : '商业化模式尚不明朗，建议在找到第一批付费用户前保持灵活，不过早固定收费方式。',
    signal: (c.isSaaS || c.isB2B) ? 'positive' : c.isPlatform ? 'concern' : 'neutral',
  };

  const action: DimensionAssessment = {
    num: '08', title: '第一步行动',
    assessment: c.isB2B
      ? '现在就可以做：列出 10 家目标公司，找到内部的产品经理或运营负责人，完成 3 次深度访谈。'
      : c.isDev
      ? '现在就可以做：在 GitHub 或 Product Hunt 发一个最简单的演示，收集 50 个真实评论。'
      : '现在就可以做：用 Notion 或表单搭建一个 Landing Page，测试核心文案能否吸引 100 个留资用户。',
    signal: 'positive',
  };

  return [req, market, user, tech, roadmap, risk, biz, action];
}

// ── Highlights ────────────────────────────────────────────────────────────────

function buildHighlights(idea: string, score: number): string[] {
  const c = classify(idea);
  const list: string[] = [];

  if (c.isAI && c.isAutomation) list.push('AI + 自动化的组合让用户感知价值高且直接，减少时间和错误的价值主张容易量化。');
  else if (c.isAI) list.push('AI 作为核心驱动力，可以快速拉开与传统工具的体验差距，先发优势明显。');

  if (c.isB2B) list.push('B2B 场景下用户付费意愿强，一旦打入头部客户容易形成稳定复购和转介绍。');
  else if (c.isDev) list.push('开发者工具口碑传播力强，好用的产品在社区内可以形成自然病毒增长。');
  else if (c.isCreator) list.push('针对创作者的垂直工具，用户使用频率高，容易形成工作流级别的强依赖。');

  if (c.isSaaS) list.push('SaaS 模式让收入可预期，月经常性收入（MRR）是良性增长的基础。');
  if (c.isAutomation && !list.find(h => h.includes('自动化'))) list.push('核心自动化功能直接帮用户省时间，ROI 明确，是强力的销售切入点。');
  if (idea.trim().length > 100) list.push('想法定义具体清晰，说明创始人对问题有深入理解，这是一个被低估的早期优势。');

  while (list.length < 3) {
    const fallbacks = [
      '切入点垂直，避免了平台陷阱，更容易在特定场景下做到极致。',
      '当前 AI 基础设施成熟，实现成本低，可以快速完成 MVP 并验证市场反应。',
      '解决的是真实工作流中的痛点，不是"有了更好"而是"没有不行"的需求类型。',
    ];
    const candidate = fallbacks.find(f => !list.includes(f));
    if (candidate) list.push(candidate); else break;
  }

  return list.slice(0, 3);
}

// ── Risks ─────────────────────────────────────────────────────────────────────

function buildRisks(idea: string, score: number): string[] {
  const c = classify(idea);
  const list: string[] = [];

  list.push(inferMainRisk(idea));

  if (c.isAI) list.push('AI API 调用成本会随用户规模线性增长，早期定价如果太低会压缩毛利率，难以调整。');
  if (c.isPlatform && !c.isB2B) list.push('双边平台冷启动需要同时积累供给和需求，任何一端不足都会导致体验崩塌。');
  if (!c.isB2B) list.push('C 端或开发者工具获客成本不可忽视，需要找到至少一个可持续的低成本获客渠道。');
  if (c.isB2B) list.push('B2B 销售周期长，现金流压力需要提前规划，建议争取 3-5 个早期客户的 LOI 后再大规模投入。');

  while (list.length < 3) {
    const fallbacks = [
      '竞品可能在你验证市场后快速跟进，需要尽早建立数据壁垒或用户习惯锁定。',
      '产品早期留存率往往低于预期，需要在增长前先把核心功能的 Day-7 留存做到 40% 以上。',
    ];
    const candidate = fallbacks.find(f => !list.includes(f));
    if (candidate) list.push(candidate); else break;
  }

  return [...new Set(list)].slice(0, 3);
}

// ── AI-generated brief type ────────────────────────────────────────────────────

export interface AIBriefData {
  score: number;
  verdict: 'GO' | 'MAYBE' | 'NO-GO';
  summaryLine: string;
  verdictReason: string;
  highlights: string[];
  risks: string[];
  firstAction: string;
  dimensions: DimensionAssessment[];
}

// ── Main export ───────────────────────────────────────────────────────────────

export function buildProductBrief(idea: string): ProductBriefData {
  const score = calcScore(idea);
  const verdict: ProductBriefData['verdict'] = score >= 76 ? 'GO' : score >= 60 ? 'MAYBE' : 'NO-GO';
  const c = classify(idea);

  const verdictReason =
    verdict === 'GO'
      ? '需求清晰，市场信号积极，商业化路径可见，值得推进到 MVP 阶段。'
      : verdict === 'MAYBE'
      ? '方向有机会，但核心假设还未验证，建议先做小规模用户访谈再决定是否投入资源。'
      : '当前描述的方向风险较高或范围过宽，建议重新聚焦核心场景后再评估。';

  const summaryLine =
    c.isAI && c.isB2B ? `这是一个 AI 驱动的 B2B 工具，解决${idea.length > 30 ? '特定业务流程中的' : ''}效率痛点，目标用户有明确付费意愿和预算。`
    : c.isAI ? `这是一个 AI 驱动的产品，核心价值在于让用户用更短时间完成原来需要专业技能才能做到的事。`
    : c.isB2B ? `这是一个面向企业的 SaaS 工具，目标是帮助特定角色提升效率或降低成本，B2B 商业路径相对清晰。`
    : `这是一个针对特定用户群体的垂直产品，核心价值主张需要通过真实用户反馈来进一步验证和打磨。`;

  const firstAction =
    c.isB2B
      ? '立刻联系 5 家目标公司的相关负责人，完成深度访谈，确认他们愿意为此付费的心理价位。'
      : c.isDev
      ? '用最简单的形式（哪怕是命令行工具）把核心功能跑通，发到开发者社区收集真实反馈。'
      : '用一页 Landing Page 描述核心价值主张，投放给目标用户，测试注册转化率是否超过 5%。';

  return {
    score,
    verdict,
    verdictReason,
    summaryLine,
    dimensions: buildDimensions(idea, score),
    highlights: buildHighlights(idea, score),
    risks: buildRisks(idea, score),
    firstAction,
  };
}

// Keep legacy export for any existing callers
export function buildDecisionCard(idea: string): DecisionCardData {
  const score = calcScore(idea);
  const verdict: DecisionCardData['verdict'] = score >= 76 ? 'GO' : score >= 60 ? 'MAYBE' : 'NO-GO';
  const oneLiner = idea.length > 72 ? `${idea.slice(0, 72).trim()}...` : idea.trim();
  const marketSignal =
    score >= 75 ? '有明确痛点和付费可能，适合先做垂直 MVP。'
    : score >= 60 ? '方向有机会，但需要先缩窄场景和验证谁最愿意买单。'
    : '更像功能集合，不像已经成立的刚需产品。';
  return {
    score, verdict, oneLiner,
    targetUser: '有明确问题的早期产品发起者',
    marketSignal,
    mainRisk: inferMainRisk(idea),
    firstStep: '先找 5 个目标用户完成深度访谈，验证付费意愿。',
  };
}

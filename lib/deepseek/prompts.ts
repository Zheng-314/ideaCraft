export const DOC_PROMPTS: Record<string, string> = {

  overview: `对以下产品想法生成【产品总览】，返回严格的 JSON（不要任何其他文字、不要 markdown 代码块、不要解释）：

{
  "score": 75,
  "verdict": "GO",
  "summaryLine": "一句话总结这个想法的核心价值和定位（20-40字，要具体，引用想法中的关键元素）",
  "verdictReason": "2-3句话解释评分依据，结合想法的具体内容，不要空话套话",
  "highlights": [
    "最大的机会1（具体、有针对性，引用想法中的功能或场景）",
    "最大的机会2",
    "最大的机会3"
  ],
  "risks": [
    "最大的挑战或风险1（具体、可操作，指出想法中的薄弱环节）",
    "最大的挑战或风险2",
    "最大的挑战或风险3"
  ],
  "firstAction": "现在就应该做的一件最具体的事（要可执行，不要泛泛而谈）",
  "dimensions": [
    {"num":"01","title":"需求分析","assessment":"对该维度的2句话评估，引用想法中的具体内容","signal":"positive"},
    {"num":"02","title":"市场分析","assessment":"...","signal":"neutral"},
    {"num":"03","title":"用户分析","assessment":"...","signal":"concern"},
    {"num":"04","title":"技术架构","assessment":"...","signal":"positive"},
    {"num":"05","title":"实现步骤","assessment":"...","signal":"neutral"},
    {"num":"06","title":"风险管理","assessment":"...","signal":"concern"},
    {"num":"07","title":"商业化","assessment":"...","signal":"positive"},
    {"num":"08","title":"第一步行动","assessment":"...","signal":"positive"}
  ]
}

要求：
- score: 30-95 的整数，基于想法的实际质量（具体性、可行性、市场潜力），不要虚高
- verdict: score>=76为"GO"，60-75为"MAYBE"，<60为"NO-GO"
- signal: "positive"（看好）或 "concern"（担忧），至少2个concern
- 每个 assessment 必须引用想法中的具体功能或场景，不要泛泛而谈
- highlights 和 risks 要具体、有针对性，不要模板化的套话
- 直接输出 JSON，不要任何额外文字`,

  insight: `对以下产品想法生成【产品洞察报告】，覆盖四个板块，简洁有力。

板块一：用户分析
- 目标用户画像（2句话：年龄/职业/行为特征）
- 核心痛点（用户现在怎么解决，有什么不满）
- 需求优先级表：table列出P0/P1/P2需求（功能名、级别、理由）

板块二：典型用户与场景
- 2个虚拟用户（姓名+背景+目标，各2句）
- 1个具体使用场景故事

板块三：可行性判断
- 需求真实性：一句话结论+依据
- 方案匹配度、技术可行性、资源可行性各一句话
- 用 <div class="highlight"> 给出总体判断

板块四：假需求风险
- 1-2个可能是伪需求的功能，标注风险等级 <span class="risk-badge risk-high/med/low">高/中/低</span>，给出验证方法

HTML格式输出，用h3/h4/p/ul/li/table标签，不输出markdown，只输出HTML片段。`,

  business: `对以下产品想法生成【商业化分析报告】，覆盖五个板块，数据要具体。

板块一：市场规模
- TAM/SAM/SOM表（规模估算+依据）
- 市场时机判断：Too early / Just right / Too late，一句理由

板块二：竞品分析
- 直接竞品对比表（竞品名、核心功能、定价、弱点、威胁度用risk-badge）
- 用 <div class="highlight"> 写出你的差异化核心

板块三：商业化路径
- MVP、增长、规模化三个阶段各一句核心策略

板块四：成本估算
- 固定+变动成本各一行估算，盈亏平衡点需要多少付费用户

板块五：风险矩阵
- 表格列3个主要风险：描述、概率、影响（risk-badge）、缓解策略

HTML格式输出，用h3/h4/p/ul/li/table标签，不输出markdown，只输出HTML片段。`,

  tech: `对以下产品想法生成【技术方案报告】，覆盖三个板块，具体到框架和工具。

板块一：技术架构
- 前端/后端/AI模块/第三方服务，每项用 <span class="tag">技术名</span> 标注
- 核心数据流：一句话描述（输入→处理→输出）

板块二：三阶段实现步骤
- 用table列出Phase 1 MVP / Phase 2验证 / Phase 3规模化
- 列：阶段、核心功能、时间、关键里程碑

板块三：成本与配置
- 初期配置推荐+月费估算
- 用 <div class="highlight"> 总结初期启动成本（目标$0-$50/月）

HTML格式输出，用h3/h4/p/ul/li/table标签，不输出markdown，只输出HTML片段。`,

  finance: `对以下产品想法生成【利润预测报告】。数字必须根据这个具体产品的目标用户规模、定价模式和行业特征来估算，不同产品的数字差异必须显著。禁止使用通用模板数字。

板块一：用户增长预测
- 根据该产品的目标市场规模和获客渠道，估算保守/中性/乐观三档
- table展示M1/M3/M6/M12的付费用户数和付费率
- 增长假设必须引用该产品的具体获客方式和对应转化率

板块二：营收与利润（保守档）
- 基于该产品的实际定价模式给出定价假设
- table展示首年逐季度：营收、成本、毛利、累计利润
- 成本项必须包含该产品特有的成本（如API调用费、服务器、内容采购等）
- 用 <div class="highlight"> 标注盈亏平衡月份

板块三：关键财务指标
- table列出ARPU/LTV/CAC/LTV:CAC，用risk-badge判断健康度
- CAC必须基于该产品的获客渠道实际估算，不能用"¥20"这种通用数字

板块四：增长路径
- 0-100 / 100-1000 / 1000+ 付费用户三段，每段一句核心策略（必须针对该产品）

HTML格式输出，用h3/h4/p/ul/li/table标签，不输出markdown，只输出HTML片段。`,

};

export const SYSTEM_PROMPT = '你是一位资深产品顾问和创业分析师，擅长为独立开发者和早期创业团队提供专业、可执行的产品分析。分析要具体有数据、实用可操作，避免空话和套话。每份报告必须根据用户输入的具体产品想法定制，数字和结论因产品而异，禁止输出通用模板。总字数控制在600-900字之间。';

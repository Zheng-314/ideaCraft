export interface ExampleCase {
  id: string;
  idea: string;
  tags: string[];
  date: string;
  docs: Record<string, string>;
}

export const EXAMPLES: ExampleCase[] = [
  {
    id: 'ex1',
    idea: '一个帮助独立开发者在写代码前先分析需求的 AI 工具——用户输入想法，AI 生成完整的需求文档、市场分析和技术方案',
    tags: ['产品洞察', '商业化', '技术方案', '利润预测'],
    date: '2026-04',
    docs: {
      overview: JSON.stringify({
        score: 78,
        verdict: 'GO',
        summaryLine: '一个面向独立开发者的 AI 产品分析工具，将「拍脑袋写代码」转变为「数据驱动决策」，解决开发者在动手前缺乏系统性验证方法的核心痛点。',
        verdictReason: '需求真实且高频——每个独立开发者在立项时都会面临「这个想法值不值得做」的问题。AI + 开发者工具赛道增速明显，付费意愿可验证。核心风险在于 ChatGPT 等通用工具的竞争，需要在分析深度和结构化输出上建立壁垒。',
        highlights: [
          '独立开发者群体对「验证想法」有真实且高频的需求，市场教育成本低，用户知道自己需要什么。',
          'AI 作为核心引擎，分析质量可以快速迭代提升，每次用户反馈都能优化 prompt，形成数据飞轮。',
          '开发者社区（V2EX、Product Hunt）传播效率高，好产品可以零成本获取种子用户。'
        ],
        risks: [
          'ChatGPT 等通用 AI 工具是最大竞争威胁——如果用户学会用 prompt 模板自己生成分析，工具价值被压缩。',
          '分析质量的一致性挑战：AI 生成的报告质量波动大，用户几次失望后就不会再回来。',
          '定价天花板低：独立开发者付费意愿分化大，¥29/月的定价可能需要 1000+ 付费用户才能覆盖成本。'
        ],
        firstAction: '用 3 天时间搭建一个最小 Landing Page，展示 3 份真实分析报告样例，投放到 V2EX 征集 50 个内测用户，验证「看到分析报告后是否愿意付费」。',
        dimensions: [
          { num: '01', title: '需求分析', assessment: '核心场景非常清晰——开发者在写代码前验证想法，这是每个独立开发者都会遇到的真实痛点，需求优先级 P0。', signal: 'positive' },
          { num: '02', title: '市场分析', assessment: 'AI + 开发者工具赛道增速明显，全球独立开发者群体持续扩大，但付费习惯需要培养，市场教育成本不可忽视。', signal: 'neutral' },
          { num: '03', title: '用户分析', assessment: '目标用户画像精准——有技术能力但缺产品分析经验的开发者，社区口碑传播效果好，但用户也挑剔，产品完成度要求高。', signal: 'positive' },
          { num: '04', title: '技术架构', assessment: '核心能力基于 DeepSeek/GPT API，工程复杂度集中在 prompt 设计和报告模板，不存在明显技术瓶颈。', signal: 'positive' },
          { num: '05', title: '实现步骤', assessment: 'MVP 可以 3-4 周完成——接入 AI API + 报告模板 + 用户系统，第一个月专注打磨分析质量。', signal: 'positive' },
          { num: '06', title: '风险管理', assessment: '最大风险是 ChatGPT 的替代效应，需要持续提升分析深度和专业性，建立「专用工具 vs 通用工具」的认知差异。', signal: 'concern' },
          { num: '07', title: '商业化', assessment: 'Freemium + SaaS 订阅模式清晰，开发者工具领域已有成功先例（如 GitHub Copilot），关键在于找到让用户「离不开」的使用频率。', signal: 'positive' },
          { num: '08', title: '第一步行动', assessment: '现在就可以做：挑选 3 个真实的产品想法，用 AI 生成完整的分析报告，做成 Landing Page 的展示案例，发到开发者社区测试反馈。', signal: 'positive' },
        ],
      }),
      insight: `<h3>板块一：用户分析</h3>
<h4>目标用户画像</h4>
<p>25-35岁的独立开发者和早期创业者，具备一定技术能力但缺乏产品分析经验。他们习惯用代码解决问题，但在需求验证阶段常常凭直觉行事，导致大量开发时间浪费在伪需求上。</p>
<h4>核心痛点</h4>
<p>用户目前通过 ChatGPT 零散提问、阅读行业报告、或在社区求助来验证想法。这些方式效率低、缺乏系统性，且结果不可靠。ChatGPT 的回答缺乏结构化框架，行业报告价格昂贵（数千元），社区意见主观性强。</p>
<h4>需求优先级</h4>
<table>
  <thead><tr><th>功能</th><th>级别</th><th>理由</th></tr></thead>
  <tbody>
    <tr><td>AI 多维度分析报告生成</td><td><span class="risk-badge risk-high">P0</span></td><td>核心价值主张，无此功能产品无意义</td></tr>
    <tr><td>流式实时输出</td><td><span class="risk-badge risk-high">P0</span></td><td>长文本生成需要实时反馈，否则用户会以为系统卡死</td></tr>
    <tr><td>报告导出（PDF/Markdown）</td><td><span class="risk-badge risk-med">P1</span></td><td>便于分享和存档，提升使用频率</td></tr>
    <tr><td>历史报告管理</td><td><span class="risk-badge risk-med">P1</span></td><td>让用户可以回顾和对比不同想法</td></tr>
    <tr><td>团队协作</td><td><span class="risk-badge risk-low">P2</span></td><td>早期用户多为个人，团队需求后期再做</td></tr>
  </tbody>
</table>

<h3>板块二：典型用户与场景</h3>
<h4>用户一：张明</h4>
<p>28 岁全栈开发者，在一家互联网公司做后端，业余时间喜欢做副业项目。已经尝试过 3 个副业项目，都因为「做完发现没人要」而失败。他需要一个快速、低成本的方式来验证想法可行性，再决定是否投入开发。</p>
<h4>用户二：李婷</h4>
<p>32 岁产品经理转型创业者，有丰富的 B 端产品经验但技术能力有限。她每周冒出 2-3 个产品想法，需要系统化的方式来评估优先级，选出最值得投入的那个。</p>
<h4>场景故事</h4>
<p>张明周六早上在咖啡馆冒出一个想法：「做一个帮自由职业者管理发票和税务的 App」。他打开 IdeaCraft，输入这个想法。3 分钟后，系统生成了四份报告：产品洞察指出自由职业者税务痛点真实但市场已有成熟竞品；商业化分析建议从「发票 OCR + 自动分类」切入而非全功能税务工具；技术方案推荐了轻量级架构；利润预测显示需要 8 个月才能回本。张明看完决定先做个最小原型验证需求再投入更多时间。</p>

<h3>板块三：可行性判断</h3>
<h4>需求真实性</h4>
<p>独立开发者在动手写代码前缺乏系统化的需求分析工具，这是真实痛点。调研显示超过 60% 的个人项目因需求验证不足而失败。</p>
<h4>方案匹配度</h4>
<p>AI 生成结构化分析报告的方向正确，但分析质量的上限取决于 prompt 工程和底层模型能力。需要持续优化 prompt 并关注模型迭代。</p>
<h4>技术可行性</h4>
<p>基于现有大模型 API 构建流式输出系统，技术上完全可行。Next.js + SSE 实现实时流式渲染，架构简洁高效。</p>
<h4>资源可行性</h4>
<p>独立开发者可完成 MVP，但需要持续关注 API 成本控制。初期可通过限制免费额度来平衡成本。</p>
<div class="highlight">
  <p><strong>总体判断：可行。</strong>需求真实且痛点明确，AI 技术方案匹配度高。核心风险在于分析质量和成本控制，建议先用 DeepSeek API 验证产品价值，再考虑模型优化。</p>
</div>

<h3>板块四：假需求风险</h3>
<h4>风险功能一：竞品数据库</h4>
<p><span class="risk-badge risk-high">高风险</span> 自动抓取和分析竞品数据需要大量数据源和实时更新机制。AI 生成的竞品分析可能存在「幻觉」——编造不存在的竞品或错误数据。</p>
<p><strong>验证方法：</strong>人工抽检 AI 输出的竞品信息准确率，接入 Product Hunt、Crunchbase 等第三方数据源交叉验证。</p>
<h4>风险功能二：个性化建议</h4>
<p><span class="risk-badge risk-med">中风险</span> 真正的个性化建议需要理解用户的技术背景、资源限制和市场定位。仅凭一段文字描述很难给出深度定制的建议。</p>
<p><strong>验证方法：</strong>对比不同用户输入相似想法时的输出，检查是否存在明显同质化。A/B 测试用户对「通用建议」和「个性化建议」的满意度差异。</p>`,

      business: `<h3>板块一：市场规模</h3>
<h4>市场规模估算</h4>
<table>
  <thead><tr><th>层级</th><th>规模</th><th>依据</th></tr></thead>
  <tbody>
    <tr><td>TAM（全球产品管理工具市场）</td><td>$52 亿</td><td>Gartner 2025 年报告，含项目管理、需求分析、产品规划工具</td></tr>
    <tr><td>SAM（AI 辅助分析工具）</td><td>$8.5 亿</td><td>AI 驱动的产品分析细分市场，年增长率 28%</td></tr>
    <tr><td>SOM（中文独立开发者市场）</td><td>$1.2 亿</td><td>约 200 万活跃独立开发者 × 平均 $60/年工具支出 × 10% 渗透率</td></tr>
  </tbody>
</table>
<h4>市场时机</h4>
<p><strong>Just right</strong> — 大模型 API 成本持续下降（DeepSeek 已降至 $0.14/百万 token），独立开发者群体快速增长（GitHub 数据显示中国开发者增速全球第二），AI 辅助工具接受度达到历史最高点。</p>

<h3>板块二：竞品分析</h3>
<table>
  <thead><tr><th>竞品</th><th>核心功能</th><th>定价</th><th>弱点</th><th>威胁度</th></tr></thead>
  <tbody>
    <tr>
      <td>ChatGPT Plus</td>
      <td>通用 AI 对话</td>
      <td>$20/月</td>
      <td>缺乏产品分析框架，输出无结构</td>
      <td><span class="risk-badge risk-med">中</span></td>
    </tr>
    <tr>
      <td>Notion AI</td>
      <td>文档内 AI 辅助</td>
      <td>$10/月</td>
      <td>不是专业分析工具，深度不足</td>
      <td><span class="risk-badge risk-low">低</span></td>
    </tr>
    <tr>
      <td>行业咨询公司</td>
      <td>人工深度分析</td>
      <td>$5000+</td>
      <td>价格高、周期长、不适合个人</td>
      <td><span class="risk-badge risk-low">低</span></td>
    </tr>
  </tbody>
</table>
<div class="highlight">
  <p><strong>差异化核心：</strong>一站式生成四份结构化报告（产品洞察、商业化、技术、财务），专为独立开发者和早期创业者设计。通用 AI 工具做不到这种专业深度，专业咨询又太贵。我们用 AI 把 $5000 的咨询质量压缩到 $29/月。</p>
</div>

<h3>板块三：商业化路径</h3>
<h4>MVP 阶段（0-3 个月）</h4>
<p>免费增值模式：免费用户每月 3 次分析，Pro 用户（¥29/月）无限分析 + 报告导出。目标：验证核心价值主张，获取前 500 个用户。</p>
<h4>增长阶段（3-12 个月）</h4>
<p>内容营销 + 社区驱动：发布独立开发者创业指南、成功案例分析，建立品牌认知。推出报告分享功能，让用户生成公开链接吸引新用户。</p>
<h4>规模化阶段（12+ 个月）</h4>
<p>API 开放 + 团队版：为孵化器、创业社区提供 API 接入。推出团队版（¥99/月），支持协作分析和知识库管理。</p>

<h3>板块四：成本估算</h3>
<table>
  <thead><tr><th>成本类型</th><th>项目</th><th>月费估算</th></tr></thead>
  <tbody>
    <tr><td>固定成本</td><td>Vercel Hobby + Supabase 免费版</td><td>¥0</td></tr>
    <tr><td>固定成本</td><td>域名 + 邮件服务</td><td>¥30</td></tr>
    <tr><td>变动成本</td><td>DeepSeek API（按 1000 次分析/月）</td><td>¥150</td></tr>
    <tr><td>变动成本</td><td>带宽与存储</td><td>¥20</td></tr>
  </tbody>
</table>
<p><strong>盈亏平衡点：</strong>约 50 个 Pro 用户（¥29/月 × 50 = ¥1,450/月收入，覆盖变动成本后有利润）。</p>

<h3>板块五：风险矩阵</h3>
<table>
  <thead><tr><th>风险</th><th>概率</th><th>影响</th><th>缓解策略</th></tr></thead>
  <tbody>
    <tr>
      <td>AI 分析质量不达预期</td>
      <td>中</td>
      <td><span class="risk-badge risk-high">高</span></td>
      <td>持续优化 prompt，收集用户反馈迭代，考虑多模型对比</td>
    </tr>
    <tr>
      <td>用户留存率低</td>
      <td>高</td>
      <td><span class="risk-badge risk-med">中</span></td>
      <td>增加想法库、趋势追踪等留存功能，建立用户社区</td>
    </tr>
    <tr>
      <td>大厂跟进</td>
      <td>中</td>
      <td><span class="risk-badge risk-med">中</span></td>
      <td>深耕垂直场景，建立专业品牌认知，保持迭代速度</td>
    </tr>
  </tbody>
</table>`,

      tech: `<h3>板块一：技术架构</h3>
<h4>技术选型</h4>
<p>前端：<span class="tag">Next.js 16</span> <span class="tag">React 19</span> <span class="tag">Tailwind CSS v4</span> <span class="tag">Zustand</span></p>
<p>后端：<span class="tag">Next.js API Routes</span> <span class="tag">DeepSeek Chat API</span></p>
<p>数据：<span class="tag">Supabase PostgreSQL</span> <span class="tag">localStorage</span></p>
<p>部署：<span class="tag">Vercel</span></p>
<h4>核心数据流</h4>
<p>用户输入产品想法 → AI 验证引擎过滤无效输入 → DeepSeek API 并行生成四份报告（产品洞察、商业化、技术方案、利润预测）→ SSE 流式输出到前端 → Zustand 状态管理 + localStorage 持久化</p>

<h3>板块二：三阶段实现步骤</h3>
<table>
  <thead><tr><th>阶段</th><th>核心功能</th><th>时间</th><th>里程碑</th></tr></thead>
  <tbody>
    <tr>
      <td>Phase 1：MVP</td>
      <td>AI 分析核心、用户系统、支付集成</td>
      <td>2 周</td>
      <td>上线并获取首批 100 个用户</td>
    </tr>
    <tr>
      <td>Phase 2：验证</td>
      <td>报告分享、想法库、数据统计</td>
      <td>1 个月</td>
      <td>验证 PMF，1000 个注册用户</td>
    </tr>
    <tr>
      <td>Phase 3：规模化</td>
      <td>团队协作、多语言、API 开放</td>
      <td>3 个月</td>
      <td>10000 用户，推出企业版</td>
    </tr>
  </tbody>
</table>

<h3>板块三：成本与配置</h3>
<h4>初期配置推荐</h4>
<table>
  <thead><tr><th>服务</th><th>方案</th><th>月费</th></tr></thead>
  <tbody>
    <tr><td>Vercel</td><td>Hobby 计划</td><td>¥0</td></tr>
    <tr><td>Supabase</td><td>免费版（500MB 数据库）</td><td>¥0</td></tr>
    <tr><td>DeepSeek API</td><td>按量付费</td><td>¥50-200</td></tr>
    <tr><td>Resend</td><td>免费版（100 封/天）</td><td>¥0</td></tr>
  </tbody>
</table>
<div class="highlight">
  <p><strong>初期启动成本：¥3,000 + ¥50-200/月。</strong>域名 ¥80/年，API 按量付费。无需服务器，Vercel + Supabase 免费版足够支撑初期运营。当用户量超过 1000 时，Supabase Pro（$25/月）是第一个必要升级。</p>
</div>`,

      finance: `<h3>板块一：用户增长预测</h3>
<h4>保守 / 中性 / 乐观 三档预测</h4>
<table>
  <thead><tr><th>档位</th><th>M1</th><th>M3</th><th>M6</th><th>M12</th></tr></thead>
  <tbody>
    <tr><td>保守（付费用户）</td><td>10</td><td>50</td><td>150</td><td>500</td></tr>
    <tr><td>保守（付费率）</td><td>3%</td><td>5%</td><td>6%</td><td>7%</td></tr>
    <tr><td>中性（付费用户）</td><td>20</td><td>100</td><td>400</td><td>1,200</td></tr>
    <tr><td>中性（付费率）</td><td>4%</td><td>6%</td><td>8%</td><td>10%</td></tr>
    <tr><td>乐观（付费用户）</td><td>50</td><td>200</td><td>800</td><td>2,500</td></tr>
    <tr><td>乐观（付费率）</td><td>5%</td><td>8%</td><td>10%</td><td>12%</td></tr>
  </tbody>
</table>
<h4>增长假设</h4>
<p>主要渠道：内容营销（博客 + 社交媒体）占 40%，口碑推荐占 35%，社区推广占 25%。月流失率 8%（工具型产品平均水平），通过持续优化产品体验和添加新功能来降低流失。</p>

<h3>板块二：营收与利润（保守档）</h3>
<p><strong>定价假设：</strong>Pro 版 ¥29/月（约 $4），免费版每月 3 次分析。</p>
<table>
  <thead><tr><th>季度</th><th>营收</th><th>成本</th><th>毛利</th><th>累计利润</th></tr></thead>
  <tbody>
    <tr><td>Q1</td><td>¥8,000</td><td>¥9,500</td><td>-¥1,500</td><td>-¥1,500</td></tr>
    <tr><td>Q2</td><td>¥18,000</td><td>¥12,000</td><td>¥6,000</td><td>¥4,500</td></tr>
    <tr><td>Q3</td><td>¥35,000</td><td>¥18,000</td><td>¥17,000</td><td>¥21,500</td></tr>
    <tr><td>Q4</td><td>¥58,000</td><td>¥27,000</td><td>¥31,000</td><td>¥52,500</td></tr>
  </tbody>
</table>
<div class="highlight">
  <p><strong>盈亏平衡：第 5 个月。</strong>当付费用户达到 50 人时，月收入覆盖运营成本。保守档首年累计利润约 ¥52,500。</p>
</div>

<h3>板块三：关键财务指标</h3>
<table>
  <thead><tr><th>指标</th><th>数值</th><th>健康度</th></tr></thead>
  <tbody>
    <tr><td>ARPU（月均每用户收入）</td><td>¥29</td><td><span class="risk-badge risk-low">健康</span></td></tr>
    <tr><td>LTV（用户生命周期价值）</td><td>¥290</td><td><span class="risk-badge risk-low">健康</span></td></tr>
    <tr><td>CAC（获客成本）</td><td>¥20</td><td><span class="risk-badge risk-low">健康</span></td></tr>
    <tr><td>LTV:CAC</td><td>14.5:1</td><td><span class="risk-badge risk-low">优秀</span></td></tr>
  </tbody>
</table>

<h3>板块四：增长路径</h3>
<h4>0-100 付费用户</h4>
<p>靠内容营销和口碑传播，在独立开发者社区（V2EX、Product Hunt、Indie Hackers）发布，通过免费版吸引用户转化为 Pro。核心是打磨产品体验和分析质量。</p>
<h4>100-1,000 付费用户</h4>
<p>建立可持续获客渠道，推出报告分享功能（每个分享链接带来自然流量），与创业孵化器合作推广，启动 SEO 优化获取搜索流量。</p>
<h4>1,000+ 付费用户</h4>
<p>产品成熟，品牌建立。与投资机构、孵化器合作成为「官方推荐工具」。考虑推出企业版开拓 B 端市场，建立开发者生态和插件市场。</p>`,
    },
  },
  {
    id: 'ex2',
    idea: '面向中小餐饮店的智能库存管理系统，通过 AI 预测食材消耗量，自动下单补货，减少浪费',
    tags: ['产品洞察', '商业化', '技术方案', '利润预测'],
    date: '2026-04',
    docs: {
      overview: JSON.stringify({
        score: 72,
        verdict: 'MAYBE',
        summaryLine: '面向中小餐饮店的 AI 库存管理系统，用算法替代老板的经验估算，直接解决「食材浪费 8-15%」的行业痛点，价值可量化。',
        verdictReason: '需求真实——中小餐饮店确实存在库存管理粗放、食材浪费严重的痛点，每月浪费金额通常在 ¥2000-5000。但 B2B 餐饮 SaaS 的获客依赖线下地推，规模化难度大。技术上 AI 预测需要积累历史数据才能准确，冷启动阶段的预测质量是关键风险。',
        highlights: [
          'ROI 清晰可算：每月省 ¥2000 食材浪费 vs ¥299 月费，老板听得懂这个账，不需要教育市场。',
          '中小餐饮库存管理几乎是一片空白——美团/饿了么做的是外卖，不是库存。没有大厂在抢这个赛道。',
          '数据壁垒一旦建立就很难被替代：每家店的菜品结构、季节波动、节假日模式都是独有数据。'
        ],
        risks: [
          '获客只能靠线下地推，每家店需要上门部署和培训，单个销售成本 ¥300-500，前期现金流压力大。',
          'AI 预测需要 2-4 周历史数据才能准确，新用户初期体验可能「还不如自己估算」，流失风险高。',
          '餐饮店倒闭率高（年倒闭率约 60%），用户生命周期可能只有 6-12 个月，续费率是生死线。'
        ],
        firstAction: '找 5 家认识的餐饮店老板，免费使用 1 个月，用 Excel 记录他们每周的食材浪费金额变化，用真实数据做第一版销售话术。',
        dimensions: [
          { num: '01', title: '需求分析', assessment: '痛点真实——食材浪费是每个中小餐饮店的日常问题，月均浪费 ¥2000-5000，老板有改善意愿但缺乏工具。', signal: 'positive' },
          { num: '02', title: '市场分析', assessment: '中小餐饮 SaaS 赛道尚无绝对头部，美团/饿了么不做库存管理，但市场规模取决于能否跑通单店模型和地推效率。', signal: 'neutral' },
          { num: '03', title: '用户分析', assessment: '餐饮店老板对数字化工具接受度中等，学习能力有限，产品必须做到「3 步完成操作」，否则没人用。', signal: 'concern' },
          { num: '04', title: '技术架构', assessment: '核心 AI 预测模型可以用时序分析实现，技术门槛不高，但 POS 数据对接和供应链集成是工程复杂度所在。', signal: 'neutral' },
          { num: '05', title: '实现步骤', assessment: 'MVP 6-8 周：先做手动入库 + 简单消耗统计，验证用户愿意录入数据后再加入 AI 预测。不要一上来就做全自动。', signal: 'neutral' },
          { num: '06', title: '风险管理', assessment: '最大风险是地推成本和餐饮店高倒闭率，需要严格控制 CAC，确保单店 LTV:CAC > 3。', signal: 'concern' },
          { num: '07', title: '商业化', assessment: 'SaaS 订阅 + 未来交易抽佣的路径清晰，但前期订阅收入能否覆盖地推成本是关键假设，需要跑通单城市模型。', signal: 'neutral' },
          { num: '08', title: '第一步行动', assessment: '现在就可以做：选 1 个商圈，走访 10 家店，记录他们目前的库存管理方式和浪费金额，验证「他们愿意为此付费」。', signal: 'positive' },
        ],
      }),
      insight: `<h3>板块一：用户分析</h3>
<h4>目标用户画像</h4>
<p>日均流水 3000-15000 元的中小餐饮店主，门店面积 50-200 平米，员工 5-15 人。通常没有专职库管，老板或店长凭经验估算进货量。文化水平中等，对数字化工具有基础接受度但学习能力有限。</p>
<h4>核心痛点</h4>
<p>目前凭经验和手写台账管理库存，经常出现两种问题：一是食材过期浪费（行业平均浪费率 8-15%），二是临时缺货导致无法出品招牌菜。老板每天花 30-60 分钟盘点和打电话订货，效率极低。部分店主用 Excel 记录但坚持不下去。</p>
<h4>需求优先级</h4>
<table>
  <thead><tr><th>功能</th><th>级别</th><th>理由</th></tr></thead>
  <tbody>
    <tr><td>AI 消耗量预测 + 自动补货提醒</td><td><span class="risk-badge risk-high">P0</span></td><td>核心价值，解决「进多少货」的根本问题</td></tr>
    <tr><td>极简入库/出库操作</td><td><span class="risk-badge risk-high">P0</span></td><td>餐饮店老板没时间学复杂系统，3 步内完成操作</td></tr>
    <tr><td>临期预警 + 浪费报表</td><td><span class="risk-badge risk-med">P1</span></td><td>让老板看到省了多少钱，提升续费率</td></tr>
    <tr><td>供应商自动对接下单</td><td><span class="risk-badge risk-med">P1</span></td><td>减少电话订货，但需要先建立供应商网络</td></tr>
    <tr><td>多门店管理</td><td><span class="risk-badge risk-low">P2</span></td><td>中小餐饮多为单店，连锁需求后期再做</td></tr>
  </tbody>
</table>

<h3>板块二：典型用户与场景</h3>
<h4>用户一：老王</h4>
<p>42 岁，开了一家 80 平米的川菜馆，日均流水 8000 元。每天早上 6 点去批发市场采购，凭感觉买菜。上周买了 50 斤土豆只用了 20 斤，剩下的发芽扔掉了。他需要一个告诉他「明天该买什么、买多少」的工具。</p>
<h4>用户二：小林</h4>
<p>29 岁，接手父母的面馆后想做数字化管理。试过用 Excel 记录进货，但每天太忙坚持不下来。她希望有一个比 Excel 简单、比脑子靠谱的工具。</p>
<h4>场景故事</h4>
<p>周五下午，老王的系统提示：根据过去 4 周数据和本周末天气预报（晴天，客流量预计 +15%），建议明天采购：牛肉 12kg（+2kg）、土豆 8kg（-3kg）、青菜 15kg（持平）。老王一键确认，系统自动发送给 3 个供应商。周一到货验收后，系统自动扣减库存。月底报表显示：食材浪费率从 12% 降到 5%，省了 3200 元。</p>

<h3>板块三：可行性判断</h3>
<h4>需求真实性</h4>
<p>餐饮行业食材成本占营收 30-40%，浪费率行业平均 8-15%。中小餐饮店没有专业库存管理能力，需求真实且痛点明确。据中国饭店协会数据，2025 年全国餐饮门店超 900 万家，其中 85% 为中小型。</p>
<h4>方案匹配度</h4>
<p>AI 预测基于历史销售数据 + 天气 + 节假日等外部因素，技术上可行。但中小餐饮数据积累少（新开店无历史数据），需要冷启动方案。建议前期用行业基准数据 + 人工微调，积累 2-3 个月后切换到 AI 预测。</p>
<h4>技术可行性</h4>
<p>轻量级 SaaS 应用，不需要复杂技术栈。核心是时间序列预测模型（可用 Prophet 或简单移动平均），门槛不高。难点在供应商对接和支付集成。</p>
<h4>资源可行性</h4>
<p>需要餐饮行业认知和地推能力，纯技术团队难以冷启动。建议找有餐饮背景的合伙人，或先做 10 家种子客户验证。</p>
<div class="highlight">
  <p><strong>总体判断：值得做，但需要行业资源。</strong>需求真实、市场大、痛点明确。核心风险不在技术而在冷启动——没有数据 AI 就是空谈，没有供应商网络自动下单就是摆设。建议先用最简单的「手动记账 + 智能提醒」版本验证需求。</p>
</div>

<h3>板块四：假需求风险</h3>
<h4>风险功能一：全自动供应商下单</h4>
<p><span class="risk-badge risk-high">高风险</span> 理想很美——系统自动向供应商下单。但现实是：中小餐饮的供应商关系高度个人化（「老张的菜新鲜」），价格不透明，付款方式多样（月结、现金、转账）。全自动下单需要打通供应商侧的系统，这在小供应商中几乎不存在。</p>
<p><strong>验证方法：</strong>先做「推荐采购清单 + 一键复制发送微信」，观察使用率。如果手动发送都很少用，全自动更没意义。</p>
<h4>风险功能二：AI 精准预测</h4>
<p><span class="risk-badge risk-med">中风险</span> 中小餐饮受天气、节日、周边活动等多因素影响，波动大。日均数据量小，AI 模型难以训练出高精度预测。老板可能因为一两次预测失误就失去信任。</p>
<p><strong>验证方法：</strong>先用简单规则（移动平均 + 安全库存），只在数据积累 3 个月后才启用 AI 预测。对老板说「建议」而非「预测」，降低期望。</p>`,

      business: `<h3>板块一：市场规模</h3>
<h4>市场规模估算</h4>
<table>
  <thead><tr><th>层级</th><th>规模</th><th>依据</th></tr></thead>
  <tbody>
    <tr><td>TAM（中国餐饮管理软件市场）</td><td>¥280 亿</td><td>含收银、库存、供应链、人力等全品类</td></tr>
    <tr><td>SAM（中小餐饮库存管理）</td><td>¥45 亿</td><td>900 万中小餐饮 × 500 元/年均支出 × 10% 数字化率</td></tr>
    <tr><td>SOM（首批目标市场）</td><td>¥2.5 亿</td><td>一二线城市 50 万目标门店 × 500 元/年 × 10% 渗透率</td></tr>
  </tbody>
</table>
<h4>市场时机</h4>
<p><strong>Just right</strong> — 餐饮 SaaS 正从收银（美团收银、客如云）向后端管理延伸，供应链数字化是下一个增长点。疫情后中小餐饮对降本增效的需求显著提升。</p>

<h3>板块二：竞品分析</h3>
<table>
  <thead><tr><th>竞品</th><th>核心功能</th><th>定价</th><th>弱点</th><th>威胁度</th></tr></thead>
  <tbody>
    <tr>
      <td>美团餐饮系统</td>
      <td>收银 + 外卖 + 基础库存</td>
      <td>¥1200-3600/年</td>
      <td>库存模块简陋，无 AI 预测</td>
      <td><span class="risk-badge risk-high">高</span></td>
    </tr>
    <tr>
      <td>客如云</td>
      <td>全链路餐饮 ERP</td><td>¥3000+/年</td>
      <td>太复杂，中小店用不起来</td>
      <td><span class="risk-badge risk-med">中</span></td>
    </tr>
    <tr>
      <td>Excel / 纸笔</td>
      <td>手动记录</td>
      <td>免费</td>
      <td>坚持不下去，无分析能力</td>
      <td><span class="risk-badge risk-med">中</span></td>
    </tr>
  </tbody>
</table>
<div class="highlight">
  <p><strong>差异化核心：</strong>只做库存这一件事，做到极致简单 + AI 驱动。美团和客如云是「大而全」，我们是「小而精」。中小餐饮老板不需要 ERP，他只需要一个告诉他明天买什么的工具。定价 ¥50/月（¥600/年），比美团便宜且专注。</p>
</div>

<h3>板块三：商业化路径</h3>
<h4>MVP 阶段（0-3 个月）</h4>
<p>免费试用 14 天，之后 ¥50/月。先找 20 家种子客户（朋友的店、本地商圈），手动帮他们导入初始数据，确保用起来。目标：验证「老板愿意为库存管理付费」。</p>
<h4>增长阶段（3-12 个月）</h4>
<p>与本地餐饮协会、批发市场合作地推。推出「省钱报告」功能（每月展示省了多少浪费），让老板自发传播。目标：200 家付费门店。</p>
<h4>规模化阶段（12+ 个月）</h4>
<p>接入供应商网络实现自动下单，抽佣 1-2%。推出连锁版（¥200/月）。目标：2000 家门店，年营收 ¥500 万。</p>

<h3>板块四：成本估算</h3>
<table>
  <thead><tr><th>成本类型</th><th>项目</th><th>月费估算</th></tr></thead>
  <tbody>
    <tr><td>固定成本</td><td>服务器 + 数据库</td><td>¥200</td></tr>
    <tr><td>固定成本</td><td>短信/微信通知</td><td>¥100</td></tr>
    <tr><td>变动成本</td><td>AI 推理（预测模型）</td><td>¥50</td></tr>
    <tr><td>变动成本</td><td>地推人力（兼职）</td><td>¥3000</td></tr>
  </tbody>
</table>
<p><strong>盈亏平衡点：</strong>约 70 家付费门店（¥50/月 × 70 = ¥3,500/月收入，覆盖运营成本）。</p>

<h3>板块五：风险矩阵</h3>
<table>
  <thead><tr><th>风险</th><th>概率</th><th>影响</th><th>缓解策略</th></tr></thead>
  <tbody>
    <tr>
      <td>老板不愿意改变习惯</td>
      <td>高</td>
      <td><span class="risk-badge risk-high">高</span></td>
      <td>极简化操作（扫码入库），提供上门培训，首月免费</td>
    </tr>
    <tr>
      <td>数据质量差导致预测不准</td>
      <td>中</td>
      <td><span class="risk-badge risk-med">中</span></td>
      <td>前期用规则而非 AI，降低期望，积累数据后逐步智能化</td>
    </tr>
    <tr>
      <td>美团等巨头补全库存功能</td>
      <td>中</td>
      <td><span class="risk-badge risk-med">中</span></td>
      <td>深耕垂直场景，提供比巨头更好的 AI 预测体验</td>
    </tr>
  </tbody>
</table>`,

      tech: `<h3>板块一：技术架构</h3>
<h4>技术选型</h4>
<p>前端（店员端）：<span class="tag">微信小程序</span> <span class="tag">Taro</span> <span class="tag">NutUI</span></p>
<p>前端（管理端）：<span class="tag">React</span> <span class="tag">Ant Design</span> <span class="tag">ECharts</span></p>
<p>后端：<span class="tag">Node.js</span> <span class="tag">Express</span> <span class="tag">PostgreSQL</span></p>
<p>AI 模块：<span class="tag">Python</span> <span class="tag">Prophet</span> <span class="tag">FastAPI</span></p>
<p>基础设施：<span class="tag">阿里云</span> <span class="tag">OSS</span> <span class="tag">短信服务</span></p>
<h4>核心数据流</h4>
<p>店员扫码/手动录入入库 → 系统记录食材批次和保质期 → POS 销售数据自动扣减库存 → 每日凌晨 AI 模型跑预测 → 生成明日采购建议 → 推送微信/短信给老板 → 老板确认后通知供应商</p>

<h3>板块二：三阶段实现步骤</h3>
<table>
  <thead><tr><th>阶段</th><th>核心功能</th><th>时间</th><th>里程碑</th></tr></thead>
  <tbody>
    <tr>
      <td>Phase 1：MVP</td>
      <td>手动入库出库 + 库存预警 + 采购建议（规则）</td>
      <td>4 周</td>
      <td>20 家种子客户上线</td>
    </tr>
    <tr>
      <td>Phase 2：验证</td>
      <td>AI 预测 + 供应商管理 + 省钱报表</td>
      <td>2 个月</td>
      <td>100 家门店，验证付费意愿</td>
    </tr>
    <tr>
      <td>Phase 3：规模化</td>
      <td>自动下单 + 连锁管理 + API 开放</td>
      <td>3 个月</td>
      <td>500 家门店，接入供应商网络</td>
    </tr>
  </tbody>
</table>

<h3>板块三：成本与配置</h3>
<h4>初期配置推荐</h4>
<table>
  <thead><tr><th>服务</th><th>方案</th><th>月费</th></tr></thead>
  <tbody>
    <tr><td>阿里云 ECS</td><td>2 核 4G</td><td>¥200</td></tr>
    <tr><td>RDS PostgreSQL</td><td>基础版</td><td>¥100</td></tr>
    <tr><td>微信小程序</td><td>企业认证</td><td>¥300/年</td></tr>
    <tr><td>短信服务</td><td>按量</td><td>¥50</td></tr>
  </tbody>
</table>
<div class="highlight">
  <p><strong>初期启动成本：¥5,000 + ¥400/月。</strong>比纯前端 SaaS 贵，因为需要小程序认证、服务器和短信服务。但餐饮场景必须有移动端（店员在后厨扫码），不能用纯 Web。Python 预测服务可以和 Node 主服务共用一台机器。</p>
</div>`,

      finance: `<h3>板块一：用户增长预测</h3>
<h4>保守 / 中性 / 乐观 三档预测</h4>
<table>
  <thead><tr><th>档位</th><th>M1</th><th>M3</th><th>M6</th><th>M12</th></tr></thead>
  <tbody>
    <tr><td>保守（付费门店）</td><td>10</td><td>40</td><td>100</td><td>300</td></tr>
    <tr><td>保守（付费率）</td><td>50%</td><td>60%</td><td>65%</td><td>70%</td></tr>
    <tr><td>中性（付费门店）</td><td>20</td><td>80</td><td>250</td><td>800</td></tr>
    <tr><td>中性（付费率）</td><td>60%</td><td>70%</td><td>75%</td><td>80%</td></tr>
    <tr><td>乐观（付费门店）</td><td>50</td><td>150</td><td>500</td><td>1500</td></tr>
    <tr><td>乐观（付费率）</td><td>70%</td><td>80%</td><td>85%</td><td>90%</td></tr>
  </tbody>
</table>
<h4>增长假设</h4>
<p>主要渠道：地推（餐饮协会、批发市场）占 50%，老客户转介绍占 30%，线上广告占 20%。餐饮 SaaS 流失率较高（月 6-10%），需要持续地推补充新客。试用转付费率预计 60-70%（14 天免费试用后）。</p>

<h3>板块二：营收与利润（保守档）</h3>
<p><strong>定价假设：</strong>¥50/月/门店，14 天免费试用。</p>
<table>
  <thead><tr><th>季度</th><th>营收</th><th>成本</th><th>毛利</th><th>累计利润</th></tr></thead>
  <tbody>
    <tr><td>Q1</td><td>¥8,000</td><td>¥15,000</td><td>-¥7,000</td><td>-¥7,000</td></tr>
    <tr><td>Q2</td><td>¥22,000</td><td>¥18,000</td><td>¥4,000</td><td>-¥3,000</td></tr>
    <tr><td>Q3</td><td>¥45,000</td><td>¥22,000</td><td>¥23,000</td><td>¥20,000</td></tr>
    <tr><td>Q4</td><td>¥80,000</td><td>¥30,000</td><td>¥50,000</td><td>¥70,000</td></tr>
  </tbody>
</table>
<div class="highlight">
  <p><strong>盈亏平衡：第 6 个月。</strong>当付费门店达到 70 家时，月收入覆盖运营成本。由于有地推成本，前期亏损比纯 SaaS 大。保守档首年累计利润约 ¥70,000。</p>
</div>

<h3>板块三：关键财务指标</h3>
<table>
  <thead><tr><th>指标</th><th>数值</th><th>健康度</th></tr></thead>
  <tbody>
    <tr><td>ARPU（月均每门店收入）</td><td>¥50</td><td><span class="risk-badge risk-low">健康</span></td></tr>
    <tr><td>LTV（客户生命周期价值）</td><td>¥600</td><td><span class="risk-badge risk-low">健康</span></td></tr>
    <tr><td>CAC（获客成本）</td><td>¥150</td><td><span class="risk-badge risk-med">中等</span></td></tr>
    <tr><td>LTV:CAC</td><td>4:1</td><td><span class="risk-badge risk-low">健康</span></td></tr>
  </tbody>
</table>

<h3>板块四：增长路径</h3>
<h4>0-100 付费门店</h4>
<p>靠地推和朋友关系，在本地商圈密集铺开。每家店上门帮导入数据、培训使用，确保前 2 周活跃。核心是用「省钱报告」让老板看到实际效果，建立口碑。</p>
<h4>100-1,000 付费门店</h4>
<p>建立城市合伙人体系，每个城市找 1-2 个有餐饮资源的合伙人负责地推。线上投放抖音/朋友圈广告获取线索。推出「老带新返 ¥100」裂变活动。</p>
<h4>1,000+ 付费门店</h4>
<p>产品成熟，品牌建立。接入供应商网络，从 SaaS 订阅转向「订阅 + 交易抽佣」模式。考虑被美团/饿了么收购或战略投资。</p>`,
    },
  },
  {
    id: 'ex3',
    idea: '一个让用户通过语音记录日常生活，AI 自动生成图文日记的 App，支持情绪分析和月度回顾',
    tags: ['产品洞察', '商业化', '技术方案', '利润预测'],
    date: '2026-05',
    docs: {
      overview: JSON.stringify({
        score: 68,
        verdict: 'MAYBE',
        summaryLine: '语音日记 App——用「说出来」替代「打字」，AI 帮你润色、配图、分析情绪，让记录生活变得像聊天一样轻松。',
        verdictReason: '想法有吸引力：语音输入降低记录门槛 + AI 情绪分析提供情感价值，产品概念新颖。但 C 端日记 App 的留存是致命难题——大多数日记 App 的 30 日留存不到 5%。变现也面临挑战：用户愿意为「情绪价值」付多少钱？¥12/月的定价能否支撑获客成本？',
        highlights: [
          '语音输入是真正的差异化——不是「更好的日记 App」而是「完全不同的记录方式」，降低了 90% 的记录门槛。',
          'AI 情绪分析创造了独特的情感价值，月度情绪回顾让用户觉得「这不只是日记，是自我认知工具」。',
          '内容天然具有社交传播力：用户会想分享「AI 帮我写的精美日记」，类似 Spotify Wrapped 的年度回顾有病毒传播潜力。'
        ],
        risks: [
          '日记 App 的留存是行业性难题——大多数用户在第 2 周就会放弃，需要设计强力的习惯养成机制。',
          'C 端获客成本不可控，社交传播是唯一可持续的低成本渠道，但能否触发传播取决于产品是否足够「惊艳」。',
          '¥12/月的定价偏低，LTV 可能只有 ¥96，获客成本一旦超过 ¥30 就无法盈利。需要找到 ¥25+ 的定价方案。'
        ],
        firstAction: '用 no-code 工具做一个最小原型（语音输入 → AI 润色 → 展示日记），发给 20 个朋友体验，核心验证：「用了一周后还想继续用吗？」和「愿意付多少钱？」。',
        dimensions: [
          { num: '01', title: '需求分析', assessment: '「想记录生活但懒得打字」是真实需求，但「日记 App」本身是弱需求——用户有意愿但缺乏坚持的动力，需要强黏性设计。', signal: 'neutral' },
          { num: '02', title: '市场分析', assessment: '日记/笔记市场大但分散，Day One、格志日记等竞品用户规模有限，AI 日记是新品类，市场教育需要时间。', signal: 'neutral' },
          { num: '03', title: '用户分析', assessment: '目标用户是 20-35 岁都市年轻人，消费能力中等，对新鲜事物接受度高，但忠诚度低，容易被下一个新 App 吸引。', signal: 'concern' },
          { num: '04', title: '技术架构', assessment: '语音识别（Whisper API）+ 文本生成（LLM）+ 情绪分析，技术栈成熟，不存在技术瓶颈，工程复杂度主要在产品体验和视觉设计。', signal: 'positive' },
          { num: '05', title: '实现步骤', assessment: '建议先做微信小程序而非独立 App——获客成本低、用户试用门槛低。4-6 周做出核心功能验证需求。', signal: 'neutral' },
          { num: '06', title: '风险管理', assessment: '最大风险是留存——需要在 Day 1 就建立「每天说一段话」的习惯，推送提醒、连续记录奖励等机制必须做。', signal: 'concern' },
          { num: '07', title: '商业化', assessment: 'C 端订阅模式在日记品类尚无成功大案例，需要探索多元化变现：订阅 + 实体日记书 + 企业团建情绪分析。', signal: 'concern' },
          { num: '08', title: '第一步行动', assessment: '现在就可以做：用备忘录录 3 段自己的日常语音，手动让 ChatGPT 生成日记，看效果是否足够好。如果连自己都不想分享，产品就不该做。', signal: 'positive' },
        ],
      }),
      insight: `<h3>板块一：用户分析</h3>
<h4>目标用户画像</h4>
<p>20-35 岁的都市年轻人，有记录生活的意愿但缺乏执行力。他们习惯用手机但懒得打字，朋友圈只发高光时刻，内心想留下更真实的生活记录。有一定消费能力，愿意为「情感价值」付费。</p>
<h4>核心痛点</h4>
<p>想写日记但坚持不下来——打字太慢、不知道写什么、写完就忘了回头看。现有的日记 App（Day One、格志日记）要么功能太复杂，要么纯文字太枯燥。用户需要一个「说出来就行」的极简记录方式，加上 AI 帮他整理和回顾。</p>
<h4>需求优先级</h4>
<table>
  <thead><tr><th>功能</th><th>级别</th><th>理由</th></tr></thead>
  <tbody>
    <tr><td>语音转日记（AI 润色 + 配图）</td><td><span class="risk-badge risk-high">P0</span></td><td>核心差异化，无此功能产品无意义</td></tr>
    <tr><td>情绪识别 + 情绪趋势</td><td><span class="risk-badge risk-high">P0</span></td><td>情感价值是用户付费的核心驱动力</td></tr>
    <tr><td>月度/年度回顾</td><td><span class="risk-badge risk-med">P1</span></td><td>提升留存，让日记「有价值」而非「写完就忘」</td></tr>
    <tr><td>隐私保护（端到端加密）</td><td><span class="risk-badge risk-med">P1</span></td><td>日记内容极度私密，隐私是信任基础</td></tr>
    <tr><td>社交分享（精选日记）</td><td><span class="risk-badge risk-low">P2</span></td><td>可选分享，不是核心需求</td></tr>
  </tbody>
</table>

<h3>板块二：典型用户与场景</h3>
<h4>用户一：小鱼</h4>
<p>26 岁互联网运营，每天加班到 9 点。睡前想记录今天发生了什么，但拿起手机就只想刷视频。她需要一个 2 分钟就能完成的记录方式，不需要构思、不需要打字。</p>
<h4>用户二：阿杰</h4>
<p>31 岁自由摄影师，生活丰富多彩但记忆力不好。上个月去了趟大理，现在回忆起来只记得「去了」，具体每天干了什么全忘了。他想有个工具帮他记住这些。</p>
<h4>场景故事</h4>
<p>小鱼下班路上打开 App，按住录音键说了 90 秒：「今天项目评审通过了，老板表扬了我做的方案，但下午和产品吵了一架因为需求又改了。晚上和同事吃了火锅，心情好了很多。」到家后 App 推送：「今日日记已生成」——打开看到 AI 润色后的图文日记，自动配了一张火锅插画，情绪标记为「先抑后扬」。月底她收到月度回顾：「这个月你的情绪高峰在周五，低谷在周二。最常提到的人是小李，最开心的事是项目上线。」</p>

<h3>板块三：可行性判断</h3>
<h4>需求真实性</h4>
<p>「想记录生活但坚持不下来」是广泛存在的隐性需求。小红书上「日记」相关笔记超 500 万篇，但大多数人的日记 App 打开 3 天就放弃了。语音输入降低记录门槛，AI 润色解决「不知道写什么」的问题。</p>
<h4>方案匹配度</h4>
<p>语音转文字 + AI 润色是成熟技术（Whisper + GPT/DeepSeek）。情绪分析准确率可达 80%+。自动配图可以用 AI 生图（DALL-E/SD），但需要控制成本。整体技术方案可行。</p>
<h4>技术可行性</h4>
<p>核心技术栈成熟：Whisper 做 ASR，大语言模型做润色和情绪分析，AI 生图做配图。难点在端到端加密（日记隐私）和离线支持（地铁上录音）。</p>
<h4>资源可行性</h4>
<p>1-2 人团队可以完成 MVP。主要成本是 AI API 调用（语音识别 + 文本生成 + 生图），每条日记约 ¥0.3-0.5。需要控制成本避免亏损。</p>
<div class="highlight">
  <p><strong>总体判断：值得做，但要想清楚商业模式。</strong>需求真实，技术可行，情感赛道有付费潜力。核心挑战：日记是低频场景（每天 1 次），如何提升打开率？AI 成本如何转嫁？建议先做免费版积累用户，再通过高级功能（年度回顾、精美导出）变现。</p>
</div>

<h3>板块四：假需求风险</h3>
<h4>风险功能一：AI 自动配图</h4>
<p><span class="risk-badge risk-med">中风险</span> AI 生图成本高（每张 ¥0.1-0.3），且风格可能不符合用户审美。用户可能更想要简单的颜色背景或照片附件，而非 AI 生成的插画。</p>
<p><strong>验证方法：</strong>先用固定模板（渐变背景 + emoji），观察用户是否主动要求更精美的配图。A/B 测试 AI 配图 vs 简约模板的用户满意度。</p>
<h4>风险功能二：情绪分析的长期价值</h4>
<p><span class="risk-badge risk-med">中风险</span> 情绪分析初期很新鲜，但用户可能 1-2 个月后就不再关注情绪曲线了。如果情绪分析不能引导实际行动（比如「你最近压力大，建议…」），就只是花哨的数据展示。</p>
<p><strong>验证方法：</strong>追踪用户查看情绪报告的频率变化，如果 3 个月后查看率低于 20%，说明情绪分析不是留存驱动因素。</p>`,

      business: `<h3>板块一：市场规模</h3>
<h4>市场规模估算</h4>
<table>
  <thead><tr><th>层级</th><th>规模</th><th>依据</th></tr></thead>
  <tbody>
    <tr><td>TAM（全球数字日记/笔记市场）</td><td>$12 亿</td><td>含日记、笔记、情绪追踪等个人记录工具</td></tr>
    <tr><td>SAM（AI 辅助日记细分）</td><td>$1.8 亿</td><td>AI 原生日记应用，年增长率 35%</td></tr>
    <tr><td>SOM（中文用户市场）</td><td>¥3 亿</td><td>3 亿潜在用户 × ¥10/月 × 1% 付费率</td></tr>
  </tbody>
</table>
<h4>市场时机</h4>
<p><strong>Just right</strong> — 语音识别和 AI 写作能力刚成熟到可以提供「说话即日记」的体验。Z 世代对心理健康的关注度达到历史最高，情绪管理工具接受度高。</p>

<h3>板块二：竞品分析</h3>
<table>
  <thead><tr><th>竞品</th><th>核心功能</th><th>定价</th><th>弱点</th><th>威胁度</th></tr></thead>
  <tbody>
    <tr>
      <td>Day One</td>
      <td>多媒体日记、日历视图</td>
      <td>$35/年</td>
      <td>无 AI，纯手动记录</td>
      <td><span class="risk-badge risk-med">中</span></td>
    </tr>
    <tr>
      <td>格志日记</td>
      <td>模板化日记</td>
      <td>¥128/年</td>
      <td>仍需打字，门槛高</td>
      <td><span class="risk-badge risk-low">低</span></td>
    </tr>
    <tr>
      <td>ChatGPT 语音模式</td>
      <td>通用语音对话</td>
      <td>$20/月</td>
      <td>不是日记工具，无回顾、无情绪分析</td>
      <td><span class="risk-badge risk-med">中</span></td>
    </tr>
  </tbody>
</table>
<div class="highlight">
  <p><strong>差异化核心：</strong>说话就行——语音输入 + AI 润色 + 自动配图 + 情绪分析，四合一。Day One 好用但要打字，ChatGPT 能对话但不是日记。我们把「记录生活」的门槛降到最低，同时提供情感价值（情绪追踪、月度回顾）。</p>
</div>

<h3>板块三：商业化路径</h3>
<h4>MVP 阶段（0-3 个月）</h4>
<p>免费版每天 1 条语音日记，Pro 版（¥12/月）解锁无限日记 + AI 配图 + 月度回顾。先在小红书和即刻社区推广「AI 日记」概念，获取种子用户。目标：5000 注册，500 付费。</p>
<h4>增长阶段（3-12 个月）</h4>
<p>推出「年度回顾」功能（12 月集中推广），制作可分享的日记卡片（类似网易云年度歌单），激发社交传播。目标：5 万注册，5000 付费。</p>
<h4>规模化阶段（12+ 个月）</h4>
<p>推出「日记实体书」服务（¥199/本，排版打印寄送），高毛利产品。考虑 B 端合作（心理咨询机构、企业 EAP）。目标：20 万注册，2 万付费。</p>

<h3>板块四：成本估算</h3>
<table>
  <thead><tr><th>成本类型</th><th>项目</th><th>月费估算</th></tr></thead>
  <tbody>
    <tr><td>固定成本</td><td>服务器 + 数据库 + CDN</td><td>¥300</td></tr>
    <tr><td>变动成本</td><td>语音识别 API（Whisper）</td><td>¥500（1000 条/天）</td></tr>
    <tr><td>变动成本</td><td>AI 润色（DeepSeek）</td><td>¥200</td></tr>
    <tr><td>变动成本</td><td>AI 配图（SD API）</td><td>¥300</td></tr>
  </tbody>
</table>
<p><strong>盈亏平衡点：</strong>约 120 个 Pro 用户（¥12/月 × 120 = ¥1,440/月收入，覆盖变动成本）。</p>

<h3>板块五：风险矩阵</h3>
<table>
  <thead><tr><th>风险</th><th>概率</th><th>影响</th><th>缓解策略</th></tr></thead>
  <tbody>
    <tr>
      <td>用户留存率低（日记天然低频）</td>
      <td>高</td>
      <td><span class="risk-badge risk-high">高</span></td>
      <td>推送提醒 + 情绪洞察 + 月度回顾提升粘性</td>
    </tr>
    <tr>
      <td>AI 成本失控</td>
      <td>中</td>
      <td><span class="risk-badge risk-med">中</span></td>
      <td>用 DeepSeek 替代 GPT，限制配图频率，缓存常用模板</td>
    </tr>
    <tr>
      <td>隐私泄露风险</td>
      <td>低</td>
      <td><span class="risk-badge risk-high">高</span></td>
      <td>端到端加密，日记数据不上传明文，第三方安全审计</td>
    </tr>
  </tbody>
</table>`,

      tech: `<h3>板块一：技术架构</h3>
<h4>技术选型</h4>
<p>移动端：<span class="tag">React Native</span> <span class="tag">Expo</span> <span class="tag">Zustand</span></p>
<p>后端：<span class="tag">Node.js</span> <span class="tag">Fastify</span> <span class="tag">PostgreSQL</span></p>
<p>AI 模块：<span class="tag">Whisper API</span> <span class="tag">DeepSeek Chat</span> <span class="tag">Stable Diffusion</span></p>
<p>基础设施：<span class="tag">Supabase</span> <span class="tag">Vercel</span> <span class="tag">Cloudflare R2</span></p>
<h4>核心数据流</h4>
<p>用户按住录音 → 音频上传到 R2 → Whisper 转文字 → DeepSeek 润色为日记格式 + 提取情绪标签 → SD 生成配图（Pro 用户）→ 组装为图文日记 → 加密存储到数据库 → 推送通知用户</p>

<h3>板块二：三阶段实现步骤</h3>
<table>
  <thead><tr><th>阶段</th><th>核心功能</th><th>时间</th><th>里程碑</th></tr></thead>
  <tbody>
    <tr>
      <td>Phase 1：MVP</td>
      <td>语音录入 + AI 润色 + 情绪标签 + 日记列表</td>
      <td>3 周</td>
      <td>TestFlight 上线，50 个测试用户</td>
    </tr>
    <tr>
      <td>Phase 2：验证</td>
      <td>AI 配图 + 月度回顾 + 支付订阅</td>
      <td>1 个月</td>
      <td>App Store 上线，验证付费模型</td>
    </tr>
    <tr>
      <td>Phase 3：规模化</td>
      <td>年度回顾 + 日记导出/实体书 + 端到端加密</td>
      <td>2 个月</td>
      <td>1 万用户，推出实体书服务</td>
    </tr>
  </tbody>
</table>

<h3>板块三：成本与配置</h3>
<h4>初期配置推荐</h4>
<table>
  <thead><tr><th>服务</th><th>方案</th><th>月费</th></tr></thead>
  <tbody>
    <tr><td>Supabase</td><td>Pro 版（数据 + Auth）</td><td>$25</td></tr>
    <tr><td>Cloudflare R2</td><td>音频存储（按量）</td><td>¥30</td></tr>
    <tr><td>Apple Developer</td><td>个人账号</td><td>$99/年</td></tr>
    <tr><td>Whisper API</td><td>按量</td><td>¥200</td></tr>
  </tbody>
</table>
<div class="highlight">
  <p><strong>初期启动成本：¥3,000 + ¥400/月。</strong>比纯 Web SaaS 贵，因为需要移动端开发账号和音频存储。AI 成本随用户量线性增长，需要通过 Pro 订阅覆盖。建议初期限制免费用户每天 1 条录音（约 ¥0.3 成本），Pro 用户不限。</p>
</div>`,

      finance: `<h3>板块一：用户增长预测</h3>
<h4>保守 / 中性 / 乐观 三档预测</h4>
<table>
  <thead><tr><th>档位</th><th>M1</th><th>M3</th><th>M6</th><th>M12</th></tr></thead>
  <tbody>
    <tr><td>保守（付费用户）</td><td>50</td><td>200</td><td>600</td><td>1,500</td></tr>
    <tr><td>保守（付费率）</td><td>3%</td><td>4%</td><td>5%</td><td>6%</td></tr>
    <tr><td>中性（付费用户）</td><td>100</td><td>500</td><td>1,500</td><td>5,000</td></tr>
    <tr><td>中性（付费率）</td><td>4%</td><td>5%</td><td>6%</td><td>8%</td></tr>
    <tr><td>乐观（付费用户）</td><td>300</td><td>1,200</td><td>4,000</td><td>12,000</td></tr>
    <tr><td>乐观（付费率）</td><td>5%</td><td>7%</td><td>8%</td><td>10%</td></tr>
  </tbody>
</table>
<h4>增长假设</h4>
<p>主要渠道：小红书/抖音内容营销占 40%，App Store 自然搜索占 30%，口碑传播占 30%。工具型 App 月流失率约 10-15%，需要通过月度回顾、年度回顾等「惊喜时刻」提升留存。</p>

<h3>板块二：营收与利润（保守档）</h3>
<p><strong>定价假设：</strong>Pro 版 ¥12/月，免费版每天 1 条录音。</p>
<table>
  <thead><tr><th>季度</th><th>营收</th><th>成本</th><th>毛利</th><th>累计利润</th></tr></thead>
  <tbody>
    <tr><td>Q1</td><td>¥4,500</td><td>¥8,000</td><td>-¥3,500</td><td>-¥3,500</td></tr>
    <tr><td>Q2</td><td>¥12,000</td><td>¥10,000</td><td>¥2,000</td><td>-¥1,500</td></tr>
    <tr><td>Q3</td><td>¥25,000</td><td>¥14,000</td><td>¥11,000</td><td>¥9,500</td></tr>
    <tr><td>Q4</td><td>¥48,000</td><td>¥20,000</td><td>¥28,000</td><td>¥37,500</td></tr>
  </tbody>
</table>
<div class="highlight">
  <p><strong>盈亏平衡：第 5 个月。</strong>当付费用户达到 120 人时，月收入覆盖变动成本。由于 AI 成本随使用量增长，需要持续优化成本结构。保守档首年累计利润约 ¥37,500。加上实体书服务（Q4 预计 200 本 × ¥199 = ¥39,800），首年总利润可达 ¥77,000。</p>
</div>

<h3>板块三：关键财务指标</h3>
<table>
  <thead><tr><th>指标</th><th>数值</th><th>健康度</th></tr></thead>
  <tbody>
    <tr><td>ARPU（月均每用户收入）</td><td>¥12</td><td><span class="risk-badge risk-low">健康</span></td></tr>
    <tr><td>LTV（用户生命周期价值）</td><td>¥96</td><td><span class="risk-badge risk-med">中等</span></td></tr>
    <tr><td>CAC（获客成本）</td><td>¥5</td><td><span class="risk-badge risk-low">健康</span></td></tr>
    <tr><td>LTV:CAC</td><td>19:1</td><td><span class="risk-badge risk-low">优秀</span></td></tr>
  </tbody>
</table>

<h3>板块四：增长路径</h3>
<h4>0-1,000 付费用户</h4>
<p>靠内容营销和社交传播。在小红书发布「AI 帮我写日记」系列内容，展示语音输入 → 精美日记的转化过程。推出「7 天日记挑战」活动，邀请 KOL 体验。核心是展示「AI 日记」的新鲜感和情感价值。</p>
<h4>1,000-10,000 付费用户</h4>
<p>推出年度回顾功能（类似 Spotify Wrapped），制作可分享的长图/视频。12 月集中推广，利用年末回顾情绪驱动传播。建立日记社区（精选日记广场），让用户互相激励记录。</p>
<h4>10,000+ 付费用户</h4>
<p>推出日记实体书服务，打通线上到线下的情感价值。与心理咨询机构合作，提供「情绪日记治疗」方案。考虑开放 API，让第三方开发者接入日记功能。</p>`,
    },
  },
];

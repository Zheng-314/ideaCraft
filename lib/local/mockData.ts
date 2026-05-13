export const MOCK_DOCUMENTS: Record<string, (idea: string) => string> = {
  insight: (idea) => `<h3>板块一：用户分析</h3>
<p>目标用户为 25-40 岁的产品经理与独立开发者，月收入 1-3 万，熟悉工具产品，习惯用 Notion/飞书处理信息。</p>
<p>核心痛点：现有产品分析要么太散（自己拼凑模板），要么太贵（咨询费高昂），没有快速、专业、低成本的方案。</p>
<h4>需求优先级</h4>
<table>
<tr><th>功能</th><th>级别</th><th>理由</th></tr>
<tr><td>AI 快速分析</td><td>P0</td><td>核心价值主张</td></tr>
<tr><td>报告导出</td><td>P0</td><td>用户复用场景高</td></tr>
<tr><td>团队协作</td><td>P2</td><td>MVP 不需要</td></tr>
</table>
<h3>板块二：典型用户画像</h3>
<p><strong>用户 A · 张伟，28岁，初级 PM</strong>：刚接到一个新产品方向，老板要他明天给出可行性分析。他没时间查资料，需要一个快速出稿的工具。</p>
<p><strong>用户 B · 陈晓，34岁，独立开发者</strong>：有了一个 SaaS 想法，想在动手写代码前先验证市场，但不知道从哪里开始。</p>
<h3>板块三：可行性分析</h3>
<div class="highlight">需求真实：用户确实在为"产品分析太费时"苦恼，有大量 Reddit/知乎帖子印证了这一点。解决方案匹配度高，技术上可行，独立开发者 2-4 周内可完成 MVP。</div>
<h3>板块四：假需求风险</h3>
<p>可能是伪需求的功能：<strong>团队实时协作</strong>——MVP 阶段用户更关心报告质量，协作是后期需求。</p>
<p>风险等级：<span class="risk-badge risk-low">低</span>，通过落地页测试预注册量可快速验证。`,

  business: (idea) => `<h3>板块一：市场规模</h3>
<table>
<tr><th>层级</th><th>规模</th><th>依据</th></tr>
<tr><td>TAM</td><td>$120亿</td><td>全球 B2B SaaS 工具市场</td></tr>
<tr><td>SAM</td><td>$8亿</td><td>产品/创业分析细分</td></tr>
<tr><td>SOM</td><td>$200万</td><td>早期可攻占的独立开发者群体</td></tr>
</table>
<p>市场时机：<strong>Just right</strong>——AI 工具进入大众视野，用户接受度高，但垂直产品分析工具尚未出现领导者。</p>
<h3>板块二：竞品分析</h3>
<table>
<tr><th>竞品</th><th>核心功能</th><th>定价</th><th>弱点</th><th>威胁度</th></tr>
<tr><td>通用 AI（ChatGPT）</td><td>万能</td><td>$20/月</td><td>无结构化输出</td><td><span class="risk-badge risk-med">中</span></td></tr>
<tr><td>Notion AI</td><td>文档生成</td><td>$10/月</td><td>不懂产品逻辑</td><td><span class="risk-badge risk-low">低</span></td></tr>
</table>
<div class="highlight">差异化优势：专注产品分析场景，结构化输出（产品洞察 + 商业化 + 技术方案 + 财务预测），一键完成，不需要用户自己写 Prompt。</div>
<h3>板块三：商业化路径</h3>
<p>MVP：Freemium，每月 3 次免费分析，Pro ¥99/月。第一块钱来自早期用户口碑，无需广告。</p>
<h3>板块四：成本管理</h3>
<p>固定成本：服务器约 $30/月（Vercel + Supabase 免费层），人力为独立开发者自投入。盈亏平衡点：约 50 名付费用户。</p>
<h3>板块五：风险矩阵</h3>
<table>
<tr><th>风险</th><th>概率</th><th>影响</th><th>缓解策略</th></tr>
<tr><td>AI 成本上涨</td><td><span class="risk-badge risk-low">低</span></td><td><span class="risk-badge risk-med">中</span></td><td>控制 Token 用量</td></tr>
<tr><td>竞品跟进</td><td><span class="risk-badge risk-med">中</span></td><td><span class="risk-badge risk-med">中</span></td><td>加速积累用户数据</td></tr>
</table>`,

  tech: (idea) => `<h3>板块一：技术架构</h3>
<p>前端：<span class="tag">Next.js 15</span> <span class="tag">React 19</span> <span class="tag">Framer Motion</span> <span class="tag">Zustand</span>，部署在 <span class="tag">Vercel</span>。</p>
<p>后端：<span class="tag">Next.js API Routes</span> <span class="tag">Supabase</span>（Auth + DB + Storage），无需独立服务器。</p>
<p>AI 模块：<span class="tag">DeepSeek API</span>，流式输出（SSE），max_tokens 2000，备用方案接 <span class="tag">OpenAI GPT-4o-mini</span>。</p>
<p>核心数据流：用户输入 → /api/analyze/stream → DeepSeek SSE → Zustand store → DOM 渲染。</p>
<h3>板块二：实现步骤</h3>
<table>
<tr><th>阶段</th><th>功能</th><th>时间</th><th>里程碑</th></tr>
<tr><td>Phase 1 MVP</td><td>输入 + AI 分析 + 4份报告展示</td><td>1-2周</td><td>能让第一个用户付费</td></tr>
<tr><td>Phase 2 验证</td><td>付费墙 + 报告导出 + 用户库</td><td>2-4周</td><td>100 名注册用户</td></tr>
<tr><td>Phase 3 规模化</td><td>CDN + 缓存 + 团队协作</td><td>之后</td><td>MRR $1000</td></tr>
</table>
<h3>板块三：服务器配置与成本</h3>
<div class="highlight">初期成本几乎为零：Vercel Hobby 免费层 + Supabase 免费层 + DeepSeek API（按量付费，每次分析约 ¥0.5）。月成本控制在 $0-$20 以内直到 MRR 破千。</div>`,

  finance: (idea) => `<h3>板块一：用户增长预测（首年）</h3>
<table>
<tr><th>月份</th><th>总注册</th><th>付费用户</th><th>付费率</th></tr>
<tr><td>M1</td><td>200</td><td>10</td><td>5%</td></tr>
<tr><td>M3</td><td>800</td><td>48</td><td>6%</td></tr>
<tr><td>M6</td><td>2500</td><td>175</td><td>7%</td></tr>
<tr><td>M12</td><td>6000</td><td>480</td><td>8%</td></tr>
</table>
<p>增长假设：主要渠道为 Product Hunt + 独立开发者社群，月流失率 8%，K 因子约 0.3。</p>
<h3>板块二：营收与利润预测（保守档）</h3>
<p>定价假设：¥99/月，付费率 5-8%。</p>
<table>
<tr><th>季度</th><th>营收</th><th>成本</th><th>毛利</th><th>累计利润</th></tr>
<tr><td>Q1</td><td>¥3,000</td><td>¥1,500</td><td>¥1,500</td><td>-¥8,500</td></tr>
<tr><td>Q2</td><td>¥12,000</td><td>¥3,000</td><td>¥9,000</td><td>¥500</td></tr>
<tr><td>Q3</td><td>¥28,000</td><td>¥5,000</td><td>¥23,000</td><td>¥23,500</td></tr>
<tr><td>Q4</td><td>¥47,000</td><td>¥7,000</td><td>¥40,000</td><td>¥63,500</td></tr>
</table>
<div class="highlight">盈亏平衡点预计在 Q2 末（约第5个月），届时付费用户约 120 名。</div>
<h3>板块三：关键财务指标</h3>
<table>
<tr><th>指标</th><th>数值</th><th>判断</th></tr>
<tr><td>ARPU（月）</td><td>¥99</td><td>—</td></tr>
<tr><td>LTV（12个月留存）</td><td>¥742</td><td>—</td></tr>
<tr><td>CAC（平均）</td><td>¥80</td><td>—</td></tr>
<tr><td>LTV/CAC</td><td>9.3</td><td><span class="risk-badge risk-low">健康 &gt;3</span></td></tr>
</table>
<h3>板块四：增长路径建议</h3>
<p><strong>0-100 付费用户</strong>：靠内容营销（写博客/发推特）+ Product Hunt 发布，不花钱买广告。</p>
<p><strong>100-1000 付费用户</strong>：推出年付优惠（7折）提升 LTV，增加分享功能提升 K 值。</p>
<p><strong>1000+</strong>：推出团队版（¥299/月），开放 API，建立护城河。`,
};

export async function simulateAnalysis(idea: string, docId: string): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const mockContent = MOCK_DOCUMENTS[docId];
      resolve(mockContent ? mockContent(idea) : '暂无内容');
    }, 2000 + Math.random() * 2000);
  });
}

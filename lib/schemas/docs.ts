export const DOC_SCHEMA = [
  { id: 'overview', num: '00', title: '产品总览',   subtitle: '评分 · 机会 · 风险 · 行动', color: 'var(--accent)' },
  { id: 'insight',  num: '01', title: '产品洞察',   subtitle: '用户 · 需求 · 可行性验证', color: 'var(--doc1)' },
  { id: 'business', num: '02', title: '商业化分析', subtitle: '市场 · 竞品 · 变现路径',   color: 'var(--doc2)' },
  { id: 'tech',     num: '03', title: '技术方案',   subtitle: '架构 · 实现 · 服务器配置', color: 'var(--doc3)' },
  { id: 'finance',  num: '04', title: '利润预测',   subtitle: '用户增长 · 营收 · 回本',   color: 'var(--doc7)' },
] as const;

export type DocId = typeof DOC_SCHEMA[number]['id'];
export type DocType = typeof DOC_SCHEMA[number];

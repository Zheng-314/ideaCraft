// 产品定价常量
// 金额单位：分（1元 = 100分）

export const FREE_ANALYSES_PER_MONTH = 3;

export const PRO_PLAN = {
  id: 'pro_monthly',
  label: 'Pro 月度订阅',
  price: 9900, // 99 CNY
  durationDays: 30,
} as const;

export const CREDIT_PACKS = [
  { id: 'credits_5',  label: '5 次分析',  credits: 5,  price: 1500 },  // 15 CNY
  { id: 'credits_10', label: '10 次分析', credits: 10, price: 2900 },  // 29 CNY
  { id: 'credits_30', label: '30 次分析', credits: 30, price: 6900 },  // 69 CNY
] as const;

export type ProductId = typeof PRO_PLAN.id | typeof CREDIT_PACKS[number]['id'];

export function findProduct(productId: string) {
  if (productId === PRO_PLAN.id) return { ...PRO_PLAN, type: 'subscription' as const };
  const pack = CREDIT_PACKS.find(p => p.id === productId);
  if (pack) return { ...pack, type: 'credit_pack' as const };
  return null;
}

export function formatPrice(cents: number): string {
  return `¥${(cents / 100).toFixed(0)}`;
}

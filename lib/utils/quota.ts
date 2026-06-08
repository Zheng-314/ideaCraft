// 配额检查与消耗系统
import { prisma } from '@/lib/db';
import { FREE_ANALYSES_PER_MONTH } from './pricing';

export interface QuotaResult {
  allowed: boolean;
  reason: 'pro' | 'free_quota' | 'credits' | 'exhausted';
  remaining: number; // 本月免费额度剩余
  credits: number;   // 购买次数包余额
  isPro: boolean;
}

// 检查用户配额状态
export async function checkQuota(userId: string): Promise<QuotaResult> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      plan: true,
      analysesThisMonth: true,
      monthResetAt: true,
      credits: true,
      subscriptionEndAt: true,
    },
  });

  // 检查订阅是否到期
  if (user.plan === 'pro' && user.subscriptionEndAt && user.subscriptionEndAt < new Date()) {
    await prisma.user.update({
      where: { id: userId },
      data: { plan: 'free', subscriptionEndAt: null },
    });
    return checkQuota(userId);
  }

  // Pro 用户无限制
  if (user.plan === 'pro') {
    return { allowed: true, reason: 'pro', remaining: Infinity, credits: user.credits, isPro: true };
  }

  // 月份重置（惰性检查）
  const now = new Date();
  const resetDate = new Date(user.monthResetAt);
  if (now.getMonth() !== resetDate.getMonth() || now.getFullYear() !== resetDate.getFullYear()) {
    await prisma.user.update({
      where: { id: userId },
      data: { analysesThisMonth: 0, monthResetAt: now },
    });
    return {
      allowed: true,
      reason: 'free_quota',
      remaining: FREE_ANALYSES_PER_MONTH,
      credits: user.credits,
      isPro: false,
    };
  }

  const remaining = FREE_ANALYSES_PER_MONTH - user.analysesThisMonth;

  // 免费额度还有剩余
  if (remaining > 0) {
    return { allowed: true, reason: 'free_quota', remaining, credits: user.credits, isPro: false };
  }

  // 免费用完，检查次数包
  if (user.credits > 0) {
    return { allowed: true, reason: 'credits', remaining: 0, credits: user.credits, isPro: false };
  }

  // 全部用尽
  return { allowed: false, reason: 'exhausted', remaining: 0, credits: 0, isPro: false };
}

// 消耗配额
export async function consumeQuota(userId: string, quota: QuotaResult): Promise<void> {
  if (quota.reason === 'pro') return;

  if (quota.reason === 'free_quota') {
    await prisma.user.update({
      where: { id: userId },
      data: { analysesThisMonth: { increment: 1 } },
    });
  } else if (quota.reason === 'credits') {
    await prisma.user.update({
      where: { id: userId },
      data: { credits: { decrement: 1 } },
    });
  }
}

// 原子性检查并消耗配额（防并发双花）
export async function checkAndConsumeQuota(userId: string): Promise<QuotaResult & { consumed: boolean }> {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        plan: true,
        analysesThisMonth: true,
        monthResetAt: true,
        credits: true,
        subscriptionEndAt: true,
      },
    });

    // 订阅到期检查
    if (user.plan === 'pro' && user.subscriptionEndAt && user.subscriptionEndAt < new Date()) {
      await tx.user.update({
        where: { id: userId },
        data: { plan: 'free', subscriptionEndAt: null },
      });
      return checkAndConsumeQuota(userId);
    }

    if (user.plan === 'pro') {
      return { allowed: true, reason: 'pro' as const, remaining: Infinity, credits: user.credits, isPro: true, consumed: false };
    }

    // 月份重置
    const now = new Date();
    const resetDate = new Date(user.monthResetAt);
    if (now.getMonth() !== resetDate.getMonth() || now.getFullYear() !== resetDate.getFullYear()) {
      await tx.user.update({
        where: { id: userId },
        data: { analysesThisMonth: 1, monthResetAt: now },
      });
      return {
        allowed: true,
        reason: 'free_quota' as const,
        remaining: FREE_ANALYSES_PER_MONTH - 1,
        credits: user.credits,
        isPro: false,
        consumed: true,
      };
    }

    const remaining = FREE_ANALYSES_PER_MONTH - user.analysesThisMonth;

    if (remaining > 0) {
      await tx.user.update({
        where: { id: userId },
        data: { analysesThisMonth: { increment: 1 } },
      });
      return {
        allowed: true,
        reason: 'free_quota' as const,
        remaining: remaining - 1,
        credits: user.credits,
        isPro: false,
        consumed: true,
      };
    }

    if (user.credits > 0) {
      await tx.user.update({
        where: { id: userId },
        data: { credits: { decrement: 1 } },
      });
      return {
        allowed: true,
        reason: 'credits' as const,
        remaining: 0,
        credits: user.credits - 1,
        isPro: false,
        consumed: true,
      };
    }

    return {
      allowed: false,
      reason: 'exhausted' as const,
      remaining: 0,
      credits: 0,
      isPro: false,
      consumed: false,
    };
  });
}

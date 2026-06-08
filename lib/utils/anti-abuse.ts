// lib/utils/anti-abuse.ts
// 防滥用工具：邮箱验证 + IP 限制 + 设备指纹

import { prisma } from '@/lib/db';

// ============ 1. IP 限制 ============

const IP_LIMITS = {
  // 同一 IP 每天最多注册 3 个账号
  REGISTRATIONS_PER_DAY: 3,
  // 同一 IP 每小时最多注册 2 个账号
  REGISTRATIONS_PER_HOUR: 2,
};

/**
 * 检查 IP 注册频率
 * @returns { allowed: boolean; reason?: string }
 */
export async function checkIpRegistrationLimit(ip: string): Promise<{ allowed: boolean; reason?: string }> {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  // 查找该 IP 最近注册的账号
  const recentRegistrations = await prisma.user.count({
    where: {
      createdAt: { gte: oneDayAgo },
      // 假设 User 模型有 ip 字段，如果没有需要添加
    },
  });

  // 这里需要 User 模型有 ip 字段，暂时返回 allowed
  // 实际实现需要在注册时记录 IP
  return { allowed: true };
}

// ============ 2. 设备指纹 ============

/**
 * 生成设备指纹 ID（客户端生成，服务端验证）
 * 基于：User-Agent + 屏幕分辨率 + 时区 + 语言 + WebGL 等
 */
export function getFingerprintScript(): string {
  return `
    async function getDeviceFingerprint() {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.fillText('fingerprint', 2, 2);

      const components = [
        navigator.userAgent,
        navigator.language,
        screen.colorDepth + 'x' + screen.width + 'x' + screen.height,
        new Date().getTimezoneOffset(),
        !!window.sessionStorage,
        !!window.localStorage,
        !!window.indexedDB,
        canvas.toDataURL(),
      ];

      // 简单 hash 函数
      let hash = 0;
      const str = components.join('|||');
      for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
      }

      return Math.abs(hash).toString(36);
    }

    // 返回一个 Promise
    Promise.resolve(getDeviceFingerprint());
  `;
}

/**
 * 检查设备指纹是否已注册过
 */
export async function checkDeviceFingerprint(fingerprint: string): Promise<{
  allowed: boolean;
  existingUserId?: string;
  reason?: string;
}> {
  // 查找是否有相同指纹的用户
  const existingUser = await prisma.user.findFirst({
    where: {
      // 假设 User 模型有 deviceFingerprint 字段
      // deviceFingerprint: fingerprint,
    },
    select: { id: true, email: true, createdAt: true },
  });

  if (existingUser) {
    // 检查该用户是否还有免费额度
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // 如果是 30 天前注册的老用户，允许新注册（设备可能被转卖）
    if (existingUser.createdAt < thirtyDaysAgo) {
      return { allowed: true };
    }

    return {
      allowed: false,
      existingUserId: existingUser.id,
      reason: '该设备已注册过账号，请直接登录',
    };
  }

  return { allowed: true };
}

// ============ 3. 综合防滥用检查 ============

export interface AbuseCheckResult {
  allowed: boolean;
  reason?: string;
  existingUserId?: string;
}

/**
 * 注册时的综合防滥用检查
 */
export async function checkRegistrationAbuse(params: {
  ip: string;
  fingerprint?: string;
  email: string;
}): Promise<AbuseCheckResult> {
  // 1. 检查邮箱是否已注册
  const existingEmail = await prisma.user.findUnique({
    where: { email: params.email },
  });
  if (existingEmail) {
    return {
      allowed: false,
      reason: '该邮箱已注册',
      existingUserId: existingEmail.id,
    };
  }

  // 2. 检查设备指纹（如果有）
  if (params.fingerprint) {
    const fpCheck = await checkDeviceFingerprint(params.fingerprint);
    if (!fpCheck.allowed) {
      return fpCheck;
    }
  }

  // 3. 检查 IP 限制
  const ipCheck = await checkIpRegistrationLimit(params.ip);
  if (!ipCheck.allowed) {
    return ipCheck;
  }

  return { allowed: true };
}

// ============ 4. 免费额度滥用检测 ============

/**
 * 检测同一设备/IP 的免费额度滥用
 * 调用时机：每次使用免费额度时
 */
export async function detectQuotaAbuse(userId: string, ip: string): Promise<{
  suspicious: boolean;
  reason?: string;
}> {
  // 获取用户信息
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      plan: true,
      credits: true,
      createdAt: true,
    },
  });

  if (!user || user.plan === 'pro') {
    return { suspicious: false };
  }

  // 检查：同一 IP 下有多少免费用户
  const oneDayAgo = new Date();
  oneDayAgo.setDate(oneDayAgo.getDate() - 1);

  // 这需要 User 模型有 ip 字段
  // const usersFromSameIp = await prisma.user.count({
  //   where: {
  //     plan: 'free',
  //     ip: ip,
  //     createdAt: { gte: oneDayAgo },
  //   },
  // });

  // if (usersFromSameIp > 5) {
  //   return {
  //     suspicious: true,
  //     reason: '检测到异常使用模式',
  //   };
  // }

  return { suspicious: false };
}

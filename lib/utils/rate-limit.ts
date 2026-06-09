// 简单内存限流器（用于匿名用户 API 保护）
// 生产环境建议换 Redis 实现

const hits = new Map<string, { count: number; resetAt: number }>();

// 定期清理过期条目，防止内存泄漏
setInterval(() => {
  const now = Date.now();
  for (const [key, val] of hits) {
    if (val.resetAt < now) hits.delete(key);
  }
}, 60_000);

/**
 * 检查是否超过速率限制
 * @param key 限流键（如 IP 地址）
 * @param limit 时间窗口内允许的最大次数
 * @param windowMs 时间窗口（毫秒）
 * @returns { allowed, remaining, resetAtMs }
 */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; remaining: number; resetAtMs: number } {
  const now = Date.now();
  const entry = hits.get(key);

  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAtMs: now + windowMs });
    return { allowed: true, remaining: limit - 1, resetAtMs: now + windowMs };
  }

  entry.count++;
  if (entry.count > limit) {
    return { allowed: false, remaining: 0, resetAtMs: entry.resetAt };
  }

  return { allowed: true, remaining: limit - entry.count, resetAtMs: entry.resetAt };
}

/**
 * 获取客户端真实 IP（兼容 Vercel / Cloudflare 代理）
 */
export function getClientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return 'unknown';
}

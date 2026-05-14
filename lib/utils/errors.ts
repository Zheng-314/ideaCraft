/**
 * Map technical error messages to user-friendly Chinese messages.
 */
export function localizeError(raw: string): string {
  if (!raw) return '生成失败，请重试';

  // DeepSeek API errors
  if (raw.includes('429') || raw.includes('rate limit')) {
    return 'AI 服务繁忙，请稍后重试';
  }
  if (raw.includes('500') || raw.includes('502') || raw.includes('503')) {
    return 'AI 服务暂时不可用，请稍后重试';
  }
  if (raw.includes('401') || raw.includes('403')) {
    return 'API 认证异常，请联系管理员';
  }
  if (raw.includes('AbortError') || raw.includes('timeout') || raw.includes('aborted')) {
    return '生成超时，请重试';
  }
  if (raw.includes('network') || raw.includes('fetch failed') || raw.includes('ECONNRESET')) {
    return '网络异常，请检查后重试';
  }
  if (raw.includes('empty')) {
    return 'AI 返回内容为空，请重试';
  }

  // Fallback
  return '生成失败，请重试';
}

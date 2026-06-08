// XorPay 支付客户端封装
// 文档: https://xorpay.com/help
import crypto from 'crypto';

const XORPAY_API_BASE = 'https://xorpay.com/api';

function getAppId(): string {
  const appId = process.env.XORPAY_APP_ID;
  if (!appId) throw new Error('XORPAY_APP_ID 环境变量未设置');
  return appId;
}

function getAppSecret(): string {
  const secret = process.env.XORPAY_APP_SECRET;
  if (!secret) throw new Error('XORPAY_APP_SECRET 环境变量未设置');
  return secret;
}

// XorPay 签名：HMAC-SHA256
function sign(params: Record<string, string | number>, secret: string): string {
  const sorted = Object.keys(params)
    .sort()
    .map(k => `${k}=${params[k]}`)
    .join('&');
  return crypto.createHmac('sha256', secret).update(sorted).digest('hex');
}

export interface XorPayOrderResult {
  order_id: string;      // XorPay 订单号
  pay_url: string;       // 收银台页面地址（可直接跳转或生成二维码）
  code_url?: string;     // 纯二维码链接（如果有）
}

// 创建支付订单
export async function createOrder(params: {
  body: string;
  totalFee: number;       // 金额，单位：分
  outTradeNo: string;     // 我方订单号
  payType?: 'wechat' | 'alipay'; // 支付方式，默认 wechat
}): Promise<XorPayOrderResult> {
  const appId = getAppId();
  const secret = getAppSecret();

  const payload: Record<string, string | number> = {
    app_id: appId,
    body: params.body,
    total_fee: params.totalFee,
    out_trade_no: params.outTradeNo,
    pay_type: params.payType ?? 'wechat',
    notify_url: process.env.XORPAY_NOTIFY_URL ?? '',
  };

  const signature = sign(payload, secret);

  const res = await fetch(`${XORPAY_API_BASE}/cashier`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, sign: signature }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`XorPay 请求失败: ${res.status} ${text.slice(0, 200)}`);
  }

  const data = await res.json();

  if (data.code !== 0 && data.return_code !== 'SUCCESS') {
    throw new Error(`XorPay 错误: ${data.msg || data.return_msg || '未知错误'}`);
  }

  return {
    order_id: data.order_id ?? data.xorpay_order_id ?? '',
    pay_url: data.pay_url ?? data.cashier_url ?? '',
    code_url: data.code_url,
  };
}

// 验证 Webhook 回调签名
export function verifyWebhookSignature(data: Record<string, string>): boolean {
  const secret = getAppSecret();
  const { sign: receivedSign, ...params } = data;
  if (!receivedSign) return false;
  const expected = sign(params, secret);
  return expected === receivedSign;
}

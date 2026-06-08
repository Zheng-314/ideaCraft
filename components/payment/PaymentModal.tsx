'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface PaymentModalProps {
  productId: string;
  label: string;
  priceDisplay: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function PaymentModal({ productId, label, priceDisplay, onClose, onSuccess }: PaymentModalProps) {
  const [step, setStep] = useState<'select' | 'qr' | 'success'>('select');
  const [qrUrl, setQrUrl] = useState('');
  const [orderId, setOrderId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pollPaymentStatus = useCallback((id: string) => {
    timerRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/payment/status?orderId=${id}`);
        const data = await res.json();
        if (data.status === 'paid') {
          cleanup();
          setStep('success');
          onSuccess();
        } else if (data.status === 'failed') {
          cleanup();
          setError('支付失败，请重试');
        }
      } catch {
        // 网络错误，继续轮询
      }
    }, 3000);

    timeoutRef.current = setTimeout(() => {
      cleanup();
      setError('支付超时，请重试');
    }, 300000); // 5 分钟超时
  }, [onSuccess]);

  function cleanup() {
    if (timerRef.current) clearInterval(timerRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  }

  useEffect(() => {
    return cleanup;
  }, []);

  async function handlePay() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/payment/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '创建订单失败');
        return;
      }
      setQrUrl(data.qrCode);
      setOrderId(data.orderId);
      setStep('qr');
      pollPaymentStatus(data.orderId);
    } catch {
      setError('网络错误，请重试');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,.5)',
        backdropFilter: 'blur(4px)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -10 }}
          transition={{ duration: 0.2 }}
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: 32,
            maxWidth: 400,
            width: 'calc(100% - 48px)',
            boxShadow: '0 16px 48px rgba(0,0,0,.15)',
          }}
        >
          {/* 关闭按钮 */}
          <button
            onClick={onClose}
            style={{
              position: 'absolute',
              top: 16,
              right: 16,
              background: 'none',
              border: 'none',
              color: 'var(--muted)',
              fontSize: 16,
              cursor: 'pointer',
              padding: 4,
              lineHeight: 1,
            }}
          >
            ✕
          </button>

          {step === 'select' && (
            <div>
              <h3 style={{ fontSize: 18, fontWeight: 600, color: 'var(--text)', marginBottom: 4 }}>
                确认购买
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 24 }}>
                {label} · {priceDisplay}
              </p>

              <button
                onClick={handlePay}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '12px 20px',
                  background: '#07c160',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1,
                  marginBottom: 12,
                  fontFamily: 'var(--font-body)',
                }}
              >
                {loading ? '创建订单中...' : '微信 / 支付宝扫码支付'}
              </button>

              {error && (
                <p style={{ fontSize: 12, color: 'var(--red)', marginTop: 8 }}>{error}</p>
              )}
            </div>
          )}

          {step === 'qr' && (
            <div style={{ textAlign: 'center' }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)', marginBottom: 16 }}>
                扫码支付 {priceDisplay}
              </h3>
              {qrUrl ? (
                <img
                  src={qrUrl}
                  alt="支付二维码"
                  style={{ width: 220, height: 220, margin: '0 auto 16px', display: 'block', borderRadius: 8 }}
                />
              ) : (
                <div style={{
                  width: 220,
                  height: 220,
                  margin: '0 auto 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'var(--bg)',
                  borderRadius: 8,
                }}>
                  <span style={{
                    display: 'inline-block',
                    width: 24,
                    height: 24,
                    border: '2px solid var(--border2)',
                    borderTopColor: 'var(--accent)',
                    borderRadius: '50%',
                    animation: 'spin-ring 0.8s linear infinite',
                  }} />
                </div>
              )}
              <p style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.6 }}>
                请使用微信或支付宝扫描二维码完成支付
              </p>
              <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8 }}>
                支付成功后将自动跳转
              </p>
              {error && (
                <p style={{ fontSize: 12, color: 'var(--red)', marginTop: 12 }}>{error}</p>
              )}
            </div>
          )}

          {step === 'success' && (
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                background: 'rgba(45,122,79,.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                fontSize: 24,
              }}>
                ✓
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 600, color: '#2d7a4f', marginBottom: 8 }}>
                支付成功
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 20 }}>
                {label}已生效
              </p>
              <button
                onClick={onClose}
                style={{
                  padding: '10px 28px',
                  background: 'var(--accent)',
                  color: '#000',
                  border: 'none',
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-body)',
                }}
              >
                开始使用
              </button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

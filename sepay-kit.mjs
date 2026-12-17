// vietqr-sepay-kit — zero dependencies, Node 20+.
// thư viện nhỏ để nhận tiền chuyển khoản VN: tạo link VietQR + xác thực webhook SePay + sổ đơn hàng.
import crypto from 'node:crypto';

export function vietqrUrl({ bin, account, amount, memo, template = 'compact2' }) {
  const q = new URLSearchParams({ amount: String(Math.round(amount)) });
  if (memo) q.set('addInfo', String(memo));
  return `https://img.vietqr.io/image/${bin}-${encodeURIComponent(account)}-${template}.svg?${q.toString()}`;
}

export function normalizeContent(s) {
  return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

// SePay gửi header: Authorization: Apikey <key>. Never accept an unverified call.
export function verifySePayAuth(authHeader, apiKey) {
  if (!apiKey) return false;
  const got = String(authHeader || '').replace(/^Apikey\s+/i, '').trim();
  const a = Buffer.from(got), b = Buffer.from(apiKey);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Trả về order khớp memo (content của bank thường có chữ "CK", tên người gửi, ngày...).
export function findOrderByMemo(orders, content) {
  const c = normalizeContent(content);
  return orders.find(o => c.includes(normalizeContent(o.memo))) || null;
}

// Một đơn + payment: chỉ credit khi in + đủ tiền + memo khớp. Trả object để server quyết định.
export function matchPayment(payload, pendingOrders) {
  if (payload.transferType !== 'in') return { ok: true, skipped: 'not incoming' };
  const amount = Number(payload.transferAmount || 0);
  if (!(amount > 0)) return { ok: true, skipped: 'zero amount' };
  const order = findOrderByMemo(pendingOrders, payload.content || payload.code || '');
  if (!order) return { ok: true, skipped: 'no matching pending order' };
  if (amount + 1 < Number(order.vnd)) return { ok: true, skipped: 'underpaid', expected: order.vnd, got: amount };
  return { ok: true, order };
}

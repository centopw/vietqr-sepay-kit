// Ví dụ chạy thử: node example.mjs
// Mở http://127.0.0.1:4300 -> tạo đơn -> thấy VietQR + memo -> giả lập webhook SePay bằng curl.
import http from 'node:http';
import { vietqrUrl, verifySePayAuth, matchPayment } from './sepay-kit.mjs';

const PORT = 4300;
const API_KEY = process.env.SEPAY_API_KEY || 'test-key';
const BANK = { bin: '970422', account: '0123456789', name: 'NGUYEN VAN A' }; // thay tài khoản của bạn

const orders = [];
const seen = new Set();
let seq = 1;

const read = req => new Promise(r => { const c = []; req.on('data', d => c.push(d)); req.on('end', () => r(Buffer.concat(c).toString('utf8'))); });
const json = (res, code, o) => { const b = JSON.stringify(o); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(b); };

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');

  if (req.method === 'GET' && u.pathname === '/') {
    const o = { id: seq++, memo: 'UP' + Date.now().toString(36).toUpperCase(), vnd: 50000, status: 'pending' };
    orders.push(o);
    const qr = vietqrUrl({ ...BANK, amount: o.vnd, memo: o.memo });
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(`<meta charset="utf-8"><h1>${o.memo} — ${o.vnd}₫</h1><img src="${qr}" width="220"><p>Nội dung chuyển khoản: <b>${o.memo}</b></p>`);
  }

  if (req.method === 'POST' && u.pathname === '/sepay/webhook') {
    if (!verifySePayAuth(req.headers.authorization, API_KEY)) return json(res, 401, { success: false });
    let p = {};
    try { p = JSON.parse(await read(req) || '{}'); } catch { return json(res, 400, { success: false }); }
    const txId = String(p.id || p.referenceCode || '');
    if (!txId || seen.has(txId)) return json(res, 200, { success: true, skipped: 'duplicate' });
    seen.add(txId);
    const r = matchPayment(p, orders.filter(o => o.status === 'pending'));
    if (r.order) { r.order.status = 'paid'; r.order.sepay_id = txId; }
    return json(res, 200, { success: true, ...(r.order ? { credited: r.order.memo } : { skipped: r.skipped }) });
  }

  json(res, 404, { error: 'not found' });
}).listen(PORT, '127.0.0.1', () => console.log('http://127.0.0.1:' + PORT));

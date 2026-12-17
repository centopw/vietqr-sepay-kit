# vietqr-sepay-kit

Nhận tiền chuyển khoản ngân hàng Việt Nam trong một file, không dependency:
**link VietQR** + **xác thực webhook SePay** + **khớp đơn theo memo**.

Dành cho dev đang làm shop nhỏ, bot Zalo/Telegram, SaaS thu tiền VND — không cần thẻ quốc tế,
không cần cổng thanh toán nước ngoài.

## Gồm những gì

`sepay-kit.mjs` (Node 20+, ESM, 0 dependency):

| Hàm | Việc |
|---|---|
| `vietqrUrl({ bin, account, amount, memo })` | Link ảnh VietQR (`img.vietqr.io/image/<BIN>-<STK>-compact2.svg?amount=&addInfo=`) — số tiền + nội dung điền sẵn |
| `verifySePayAuth(authHeader, apiKey)` | So `Authorization: Apikey <key>` hằng thời gian — **luôn trả 401 nếu sai**, đừng bao giờ trả 200 cho call chưa xác thực |
| `findOrderByMemo(orders, content)` | Nội dung CK thật thường có "CK", tên người gửi, ngày — chuẩn hoá (in hoa, bỏ ký tự lạ) rồi so khớp memo |
| `matchPayment(payload, pendingOrders)` | Chỉ credit khi `transferType === 'in'`, đủ tiền, memo khớp |

## Thử trong 30 giây

```bash
node example.mjs   # mở http://127.0.0.1:4300
# rồi giả lập webhook SePay:
curl -X POST http://127.0.0.1:4300/sepay/webhook \
  -H "Authorization: Apikey test-key" -H 'content-type: application/json' \
  -d '{"id":"TX1","transferType":"in","transferAmount":50000,"content":"CK UPXXXX"}'
```

## Quy tắc bắt buộc khi nhận tiền (đã đúc vào kit)

1. **Dedupe theo `payload.id`** trước khi credit — SePay retry là bình thường.
2. **Khớp memo trong `content`** (không so bằng), vì ngân hàng chèn thêm chữ.
3. **`transferType !== 'in'` thì bỏ** — tiền ra không phải thanh toán.
4. **Thiếu tiền thì không credit** (`transferAmount + 1 < vnd`).
5. **Không khớp đơn vẫn trả 200** (tiền là thật) — nhưng **ghi lại** để người vận hành xử lý tay.
6. **Không bao giờ card/credit card hay tự lưu số thẻ** — chỉ chuyển khoản nội địa + memo.

## Giấy phép

MIT. Dùng tự do, không cần credit.

---

Được làm tại HCE — nếu bạn muốn dịch vụ dựng sẵn thanh toán VietQR/SePay cho shop hoặc bot của bạn,
xem https://llm.hce.vn/eval/ (công cụ kiểm tra API LLM) hoặc mở issue trong repo này.

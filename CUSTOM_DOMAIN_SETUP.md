# คู่มือเชื่อมต่อ Custom Domain สำหรับ WORKHARD (Cloudflare Workers)

ระบบทั้งหมดรองรับ **Custom Domain** แล้ว (ไม่มี URL แบบ Hardcode ตายตัว) เมื่อคุณซื้อโดเมน (เช่น `workhard.app` หรือ `pasework.com`) ทำตาม 4 ขั้นตอนนี้:

## 1. ผูกโดเมนใน Cloudflare Workers
1. เข้า [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → เลือก Worker **workhard**
2. ไปที่ **Settings → Domains & Routes → Add → Custom Domain**
3. กรอกโดเมนของคุณ (เช่น `workhard.pasework.com` หรือ `yourdomain.com`) Cloudflare จะออก SSL และผูก DNS ให้อัตโนมัติ

## 2. ตั้งค่า Secrets & Variables ใน Cloudflare Workers
```powershell
npx wrangler secret put APP_URL
npx wrangler secret put INVITE_FROM_EMAIL
```

| Variable | ตัวอย่างค่า | หน้าที่ |
|---|---|---|
| `APP_URL` | `https://yourdomain.com` | โดเมนหลักฝั่ง Worker (PromptPay return URL + ลิงก์เชิญอีเมล) |
| `VITE_APP_URL` | `https://yourdomain.com` | โดเมนฝั่งหน้าเว็บตอน build (ใส่ใน `.env.production`) |
| `INVITE_FROM_EMAIL` | `WORKHARD <invite@yourdomain.com>` | อีเมลผู้ส่งใน Resend (หลังยืนยันโดเมนแล้วจะส่งถึงคนนอกทุกคนได้ 100%) |

## 3. เพิ่มโดเมนใน Firebase Authentication
1. เข้า [Firebase Console](https://console.firebase.google.com/project/workhard-83131/authentication/settings) → **Authentication → Settings → Authorized domains**
2. กด **Add domain** แล้วเพิ่มโดเมนของคุณ

## 4. อัปเดต Stripe Webhook (เมื่อพร้อมรับเงินจริง Live Mode)
1. ใน [Stripe Dashboard](https://dashboard.stripe.com) → **Developers → Webhooks**
2. เพิ่ม Endpoint: `https://yourdomain.com/api/promptpay-webhook` เลือก Events: `payment_intent.succeeded`, `charge.refunded`, `charge.dispute.created`
3. อัปเดต `STRIPE_SECRET_KEY` (`sk_live_...`) และ `STRIPE_WEBHOOK_SECRET` (`whsec_...`) ด้วย `npx wrangler secret put` แล้วรัน `npm run deploy:cf`

# คู่มือเชื่อมต่อ Custom Domain สำหรับ WORKHARD

ระบบทั้งหมดในโค้ดถูกเตรียมให้รองรับ **Custom Domain** แล้ว (ไม่มี URL แบบ Hardcode ตายตัว) เมื่อคุณซื้อโดเมน (เช่น `workhard.app` หรือ `pasework.com`) ทำตาม 4 ขั้นตอนนี้ภายใน 5 นาที即可ใช้งานได้ทันที:

## 1. ผูกโดเมนใน Vercel
1. เข้า [Vercel Dashboard](https://vercel.com) → โปรเจกต์ **workhard** → **Settings → Domains**
2. กด **Add Domain** แล้วกรอกโดเมนของคุณ (เช่น `app.yourdomain.com` หรือ `yourdomain.com`)
3. นำค่า DNS (`A Record` / `CNAME`) ที่ Vercel แจ้ง ไปใส่ที่ผู้ให้บริการโดเมน (Cloudflare / Namecheap / GoDaddy)

## 2. ตั้งค่า Environment Variables ใน Vercel (Production)
ไปที่ **Vercel → Settings → Environment Variables** แล้วเพิ่ม 3 ตัวแปรนี้:

| Variable | ตัวอย่างค่า | หน้าที่ |
|---|---|---|
| `APP_URL` | `https://yourdomain.com` | ใช้เป็นโดเมนหลักของ API (PromptPay return URL + ตรวจความปลอดภัยลิงก์เชิญอีเมล) |
| `VITE_APP_URL` | `https://yourdomain.com` | ใช้สร้างลิงก์เชิญเข้าห้องในหน้าเว็บให้เป็นโดเมนจริงของคุณ |
| `INVITE_FROM_EMAIL` | `WORKHARD <invite@yourdomain.com>` | อีเมลผู้ส่งใน Resend (หลังยืนยันโดเมนใน Resend แล้วจะส่งหาอีเมลคนนอกได้ทุกคน 100%) |

## 3. เพิ่มโดเมนใน Firebase Authentication
1. เข้า [Firebase Console](https://console.firebase.google.com/project/workhard-83131/authentication/settings) → **Authentication → Settings → Authorized domains**
2. กด **Add domain** แล้วเพิ่มโดเมนของคุณ (เพื่อให้ Login ด้วย Google และลิงก์ยืนยันอีเมลทำงานบนโดเมนใหม่ได้)

## 4. อัปเดต Stripe Webhook (เมื่อพร้อมรับเงินจริง Live Mode)
1. ใน [Stripe Dashboard](https://dashboard.stripe.com) → **Developers → Webhooks**
2. เพิ่ม Endpoint: `https://yourdomain.com/api/promptpay-webhook` เลือก Event: `payment_intent.succeeded`
3. อัปเดต `STRIPE_SECRET_KEY` (`sk_live_...`) และ `STRIPE_WEBHOOK_SECRET` (`whsec_...`) ใน Vercel → กด **Redeploy**

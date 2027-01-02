# Deploy WORKHARD on Cloudflare Workers

## เตรียมโครงการและตรวจสอบโค้ด

โครงการใช้ React 19 + TypeScript + Vite 8 + Cloudflare Workers (`wrangler.jsonc`) รันทั้งหน้าเว็บ (Static Assets), API หลังบ้าน (`/api/*`), และ Daily Cron (`0 3 * * *`)

```powershell
npm ci
npm run typecheck
npm run lint
npm run test
npm run build
```

## Deploy ขึ้น Cloudflare Workers

```powershell
npm run deploy:cf
```

URL Production เริ่มต้น: `https://workhard.pasework.workers.dev`

## ตั้งค่า Secrets บน Cloudflare Workers

ไฟล์ `.env.local` ใช้ในเครื่องเท่านั้น สำหรับ Production ให้ตั้งค่าผ่าน `npx wrangler secret put <NAME>`:

- `STRIPE_SECRET_KEY` (`sk_live_...` หรือ `sk_test_...`)
- `STRIPE_WEBHOOK_SECRET` (`whsec_...`)
- `FIREBASE_SERVICE_ACCOUNT_JSON` (Service Account JSON)
- `VITE_FIREBASE_API_KEY` (Firebase Web API Key สำหรับตรวจ ID Token ฝั่ง Worker)
- `RESEND_API_KEY` และ `INVITE_FROM_EMAIL` (ส่งอีเมลเชิญคนนอก)
- `APP_URL` (เช่น `https://workhard.pasework.workers.dev` หรือ Custom Domain)

## Deploy กฎ Firebase

```powershell
firebase deploy --only firestore:rules,firestore:indexes,storage
```

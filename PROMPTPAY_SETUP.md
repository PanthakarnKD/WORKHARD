# คู่มือเปิดใช้งานระบบ PromptPay QR อัตโนมัติ (WORKHARD)

ระบบชำระเงิน **PromptPay Auto** ถูกสร้างไว้ครบทั้งฝั่งหน้าเว็บและ Vercel Serverless API (`/api/promptpay-create`, `/api/promptpay-status`, `/api/promptpay-webhook`) แล้ว เหลือเพียง **ใส่คีย์ 3 ตัวใน Vercel** เพื่อให้รับเงินเข้าบัญชีธนาคารของคุณและเติม Gold / Gold Member อัตโนมัติทันทีครับ

---

## ขั้นตอนที่ 1: เปิด PromptPay ใน Stripe (ฟรี ไม่มีค่ารายเดือน)
1. สมัครบัญชี **[Stripe Thailand](https://dashboard.stripe.com/register)** และยืนยันตัวตนรับเงินเข้าบัญชีธนาคารไทยของคุณ
2. ไปที่ **Settings → Payment methods** → เปิดใช้งาน **PromptPay**
3. ไปที่ **Developers → API keys** → คัดลอก **Secret key** (`sk_live_...` หรือ `sk_test_...` สำหรับทดสอบ)

## ขั้นตอนที่ 2: สร้าง Webhook ให้เติม Gold ทันทีหลังสแกน
1. ใน Stripe Dashboard ไปที่ **Developers → Webhooks → Add endpoint**
2. ใส่ Endpoint URL:
   ```text
   https://workhard-eta.vercel.app/api/promptpay-webhook
   ```
3. เลือก Event: **`payment_intent.succeeded`** แล้วกด Add endpoint
4. กด Reveal เพื่อคัดลอก **Signing secret** (`whsec_...`)

## ขั้นตอนที่ 3: สร้าง Firebase Service Account Key
1. เปิด **[Firebase Console → Project Settings → Service accounts](https://console.firebase.google.com/project/workhard-83131/settings/serviceaccounts/adminsdk)**
2. กด **Generate new private key** (จะได้ไฟล์ `.json`)
3. คัดลอกเนื้อหา JSON ทั้งไฟล์ (แนะนำให้ย่อเป็นบรรทัดเดียว)

## ขั้นตอนที่ 4: ใส่ Environment Variables 3 ตัวใน Vercel
ไปที่ **Vercel Dashboard → Project `workhard` → Settings → Environment Variables** แล้วเพิ่ม 3 ตัวนี้:

| ชื่อตัวแปร (Key) | ค่าที่ใส่ (Value) |
| :--- | :--- |
| `STRIPE_SECRET_KEY` | `sk_live_...` (หรือ `sk_test_...` ตอนทดสอบ) |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` จากขั้นตอนที่ 2 |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | JSON ทั้งไฟล์จากขั้นตอนที่ 3 |

จากนั้นกด **Redeploy** บน Vercel 1 ครั้ง — แค่นี้ก็สามารถสแกน PromptPay จ่ายเงินจริงและได้รับ Gold / Gold Member ทันทีภายใน 1–3 วินาทีแบบอัตโนมัติและปลอดภัย 100% แล้วครับ!

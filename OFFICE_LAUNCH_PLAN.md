# แผนเปิดใช้งานจริง & งบประมาณระบบ WORKHARD (Cloudflare Workers Launch Plan)

สรุปแนวทางการรันแอป **WORKHARD** ด้วย Stack **Cloudflare Workers + Firebase + Stripe Thailand + Resend + Sentry** อย่างคุ้มค่า ปลอดภัย และขยายตัวได้จริง

---

## 1. สถาปัตยกรรมที่คุ้มค่าที่สุด
- **Hosting + Backend API + Daily Cron**: **Cloudflare Workers** (`https://workhard.pasework.workers.dev`) — Free tier 100,000 requests/วัน, Paid เริ่มเพียง \$5/เดือน (~175 บาท)
- **Database & Auth**: **Firebase Auth + Cloud Firestore** (โควต้าฟรี 50K reads / 20K writes ต่อวัน; โค้ดออกแบบให้ประหยัด Read/Write ด้วย Custom Claims, Cache, Debounce, และ Shared Listeners)
- **Payment**: **Stripe Thailand (PromptPay QR)** — ไม่มีค่ารายเดือน หักเฉพาะตอนมีลูกค้าจ่ายจริง (~1.65% – 2.5% + VAT)
- **Email & Monitoring**: **Resend** (ฟรี 3,000 อีเมล/เดือน) + **Sentry** (Free tier)

---

## 2. แผนขยายระบบและงบประมาณโดยประมาณ (บาท/เดือน)

| ระยะ | ผู้ใช้จริง (ต่อวัน) | แผนที่แนะนำ | ค่าใช้จ่ายรวม / เดือน |
| :--- | :--- | :--- | :--- |
| **ระยะที่ 0: Soft Launch** | 1 – 500 คน | Cloudflare Workers Free + Firebase Free + Resend Free + Sentry Free | **0 บาท** |
| **ระยะที่ 1: เติบโต** | 500 – 2,000 คน | Cloudflare Workers Paid (\$5) + Firebase Blaze + โดเมน `.com` (~35 บ./ด.) | **~210 – 700 บาท** |
| **ระยะที่ 2: สเกลหลักหมื่น** | 2,000 – 10,000+ คน | Cloudflare Workers Paid (\$5) + Firebase Blaze (Pay-as-you-go) + โดเมน | **~1,500 – 4,000 บาท** |

---

## 3. Launch Checklist ก่อนเปิดรับเงินจริง
1. **ตั้งค่า Custom Domain** บน Cloudflare Workers + เพิ่มใน Firebase Authorized Domains
2. **เปิด Firebase Blaze + ตั้ง Budget Alert** (300 / 1,000 / 3,000 บาท)
3. **สลับ Stripe เป็น Live Mode** แล้วใส่ `STRIPE_SECRET_KEY` (`sk_live_...`) และ `STRIPE_WEBHOOK_SECRET` ผ่าน `npx wrangler secret put` → รัน `npm run deploy:cf`
4. **ตั้งค่าข้อมูลผู้ประกอบการ PDPA** (`VITE_OPERATOR_NAME`, `VITE_OPERATOR_ADDRESS`) และเปิด **Firebase App Check (reCAPTCHA v3)**

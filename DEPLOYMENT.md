# Deploy WORKHARD on Vercel

## เตรียมโครงการ

โครงการใช้ Vite และ React Router โดย `vercel.json` ตั้งค่า build และการเปิด URL ของหน้าแอปโดยตรงไว้แล้ว

```powershell
npm ci
npm run typecheck
npm run lint
npm run test
npm run build
```

## เชื่อม Git และ Vercel

1. สร้าง repository บน GitHub ตามบัญชีที่ต้องการ แล้วส่ง commit จากเครื่องขึ้น repository เมื่อพร้อมเผยแพร่
2. เปิด [Vercel](https://vercel.com/new) เลือก Import repository จาก GitHub
3. เลือก Framework Preset เป็น Vite, Build Command เป็น `npm run build` และ Output Directory เป็น `dist`
4. เพิ่มตัวแปร `VITE_FIREBASE_*` ทั้ง 6 รายการจาก `.env.example` ใน Project Settings → Environment Variables หากต้องการทดสอบ Firebase บนเว็บ
5. กด Deploy แล้วเปิด URL ที่ Vercel แสดง หากแก้ตัวแปรภายหลัง ให้สร้าง deployment ใหม่
6. เปิด `/database` บน URL ที่เผยแพร่และกดทดสอบการเชื่อมต่อ

ไฟล์ `.env.local` ใช้ในเครื่องเท่านั้น ให้กรอกตัวแปรผ่าน Vercel สำหรับ deployment ค่า `VITE_` จะปรากฏในแอปฝั่งเบราว์เซอร์

## ขอบเขตของแอปปัจจุบัน

หน้าฐานข้อมูลทดสอบการอ่าน Firestore ได้เมื่อมีค่าตั้งต้นและได้รับอนุญาตให้เข้าถึง ข้อมูลห้อง โปรไฟล์ และเพื่อนยังบันทึกในเบราว์เซอร์ การซิงก์หลายบัญชีและสถานะออนไลน์จริงยังไม่ได้เชื่อมต่อ

## เอกสารอ้างอิง

- [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
- [Deploying Git repositories](https://vercel.com/docs/git)
- [Environment variables](https://vercel.com/docs/environment-variables)

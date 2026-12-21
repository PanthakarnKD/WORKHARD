# เชื่อม WORKHARD กับ Cloud Firestore

## 1. เตรียมโครงการ

1. เปิด [Firebase Console](https://console.firebase.google.com/) แล้วเลือกหรือสร้างโครงการ
2. ใน Project overview เพิ่ม Web app (`</>`) และคัดลอกค่า `firebaseConfig` ที่แสดง
3. เปิด Firestore Database และสร้างฐานข้อมูล เลือกตำแหน่งที่เหมาะกับผู้ใช้ของคุณ

## 2. ใส่ค่าในเครื่อง

เปิด `C:\Workhard\.env.local` ด้วยโปรแกรมแก้ไขข้อความ แล้วกรอกค่าจาก Web app ตามตารางนี้

| ตัวแปร                               | ค่าใน firebaseConfig |
| ----------------------------------- | ------------------- |
| `VITE_FIREBASE_API_KEY`             | `apiKey`            |
| `VITE_FIREBASE_AUTH_DOMAIN`         | `authDomain`        |
| `VITE_FIREBASE_PROJECT_ID`          | `projectId`         |
| `VITE_FIREBASE_STORAGE_BUCKET`      | `storageBucket`     |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
| `VITE_FIREBASE_APP_ID`              | `appId`             |

ไฟล์ `.env.example` เป็นแม่แบบ หากยังไม่มี `.env.local` ให้คัดลอกด้วย PowerShell

```powershell
Copy-Item .env.example .env.local
```

ใช้เฉพาะค่า Web app ของ Firebase ห้ามใส่ไฟล์ service account หรือ private key ในตัวแปร `VITE_` เพราะค่ากลุ่มนี้ถูกส่งไปยังเบราว์เซอร์

## 3. เริ่มใหม่และทดสอบ

ปิดหน้าต่างเซิร์ฟเวอร์เดิม แล้วดับเบิลคลิก `start-workhard.bat` หรือรัน

```powershell
npm run dev -- --host 0.0.0.0
```

เปิด `http://localhost:5173/database` เลือก **ทดสอบการเชื่อมต่อ** เมื่อข้อมูลครบ

การทดสอบอ่าน `workhard_meta/connection` จากเซิร์ฟเวอร์ หากเอกสารยังไม่มีแต่เซิร์ฟเวอร์ตอบอ่านสำเร็จ จะถือว่าเชื่อมต่อได้ การทดสอบไม่สร้างหรือแก้ไขเอกสาร หาก Firestore ปฏิเสธการอ่าน ให้ติดต่อผู้ดูแลโครงการเพื่อจัดเตรียมการเข้าถึงที่เหมาะสม แอปนี้ยังไม่มีการเข้าสู่ระบบออนไลน์

## ตำแหน่งไฟล์

- `src/lib/firebase/config.ts` อ่านและตรวจค่าตั้งต้น
- `src/lib/firebase/firestore.ts` เริ่ม Firebase และทดสอบการอ่าน Firestore
- `src/FirebasePage.tsx` หน้าทดสอบในแอป

## ขอบเขตปัจจุบัน

หน้าทดสอบเชื่อมต่อยังไม่ได้ซิงก์ห้อง โปรไฟล์ หรือเพื่อนขึ้นคลาวด์ ข้อมูลเหล่านั้นยังเก็บในเบราว์เซอร์ การใช้งานหลายบัญชีและสถานะออนไลน์จริงต้องมีระบบบัญชี การจัดการสิทธิ์ และการซิงก์ข้อมูลเพิ่มเติมก่อนเปิดใช้งานร่วมกัน

เอกสารอ้างอิง [Firebase Web setup](https://firebase.google.com/docs/web/setup) และ [Firestore quickstart](https://firebase.google.com/docs/firestore/quickstart)

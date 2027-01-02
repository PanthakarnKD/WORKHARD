# WORKHARD

Gamified Office Online & Task Management Platform — **"รวมทีม วางแผน ปิดโปรเจกต์"**

## Tech Stack
- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS + PWA
- **Hosting, Backend API & Cron**: Cloudflare Workers (`https://workhard.pasework.workers.dev`)
- **Database & Auth**: Firebase Auth (Email / Google) + Cloud Firestore + Security Rules
- **Payments**: Stripe Thailand (PromptPay QR + Webhook)
- **Email & Monitoring**: Resend + Sentry

## Local Development

```powershell
npm ci
npm run dev -- --host 0.0.0.0
```

## Verification & Deploy

```powershell
npm run typecheck
npm run lint
npm run test
npm run build
npm run deploy:cf
```

## Documentation
- Deployment: [DEPLOYMENT.md](DEPLOYMENT.md)
- Custom Domain: [CUSTOM_DOMAIN_SETUP.md](CUSTOM_DOMAIN_SETUP.md)
- PromptPay Setup: [PROMPTPAY_SETUP.md](PROMPTPAY_SETUP.md)
- Launch Plan: [OFFICE_LAUNCH_PLAN.md](OFFICE_LAUNCH_PLAN.md)
- Security: [SECURITY.md](SECURITY.md)

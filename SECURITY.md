# WORKHARD Security Architecture (Defense-in-Depth)

## 1. Server-Enforced Firestore Security Rules (`firestore.rules`)
- **Zero-Trust Default Deny:** `match /{document=**} { allow read, write: if false; }`
- **Verified Email Requirement:** Creating/updating social documents (`workhard_user_emails`, `workhard_friend_requests`, `workhard_room_invites`, `workhard_rooms`) requires `request.auth.token.email_verified == true` and `blocked != true`.
- **Anti-Spam Write Cooldown:** `workhard_users/{uid}` enforces `request.time >= resource.data.updatedAt + duration.value(30, 's')` and `updatedAt == request.time`.
- **Anti-Fake-Email Invite Guard:** Server-side `/api/rooms/invite-check` validates RFC syntax, blocks 45+ disposable email domains & reserved domains, verifies live MX DNS records via Cloudflare DoH (`1.1.1.1`) before any Firestore write, and enforces burst + transactional durable quotas.
- **No Email Scraping:** `workhard_user_emails` strictly denies `list` queries (`allow list: if false`).
- **Sole-Admin Isolation:** Admin actions are locked to the sole admin UID + `email_verified == true` + custom claims.

## 2. Client Anti-Spam & Input Sanitization (`src/lib/security.ts`, `src/lib/emailValidation.ts`)
- Sliding-window rate limiting on login/register (`6/min`), friend search (`12/min`), and room invitations (`10/min`).
- Control-character and zero-width Unicode spoofing sanitizer (`sanitizePlainText`, `sanitizeEmailInput`).

## 3. HTTP Security Headers & Strict CSP (`public/_headers` & `worker/index.ts`)
- Strict `Content-Security-Policy` blocking inline/external script injection (`object-src 'none'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`).
- `HSTS (preload)`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.

## 4. Firebase App Check Ready (`src/lib/firebase/appCheck.ts`)
- Supports **Firebase App Check (reCAPTCHA v3)** automatically when `VITE_FIREBASE_APPCHECK_SITE_KEY` is configured and enforced in Firebase Console → App Check.

## 5. Edge DDoS & Quota Protection (Cloudflare + Google Cloud)
1. **Cloudflare WAF / Under Attack Mode:** Built into Cloudflare Edge Network; enable Bot Fight Mode / WAF rules in Cloudflare Dashboard when scaling.
2. **Firebase App Check Enforcement:** Enable reCAPTCHA v3 in Firebase Console → Build → App Check.
3. **Google Cloud Budget Alert:** Set monthly budget alerts in Google Cloud Billing to cap unexpected traffic spikes.

# WORKHARD Security Architecture (Defense-in-Depth)

## 1. Server-Enforced Firestore Security Rules (`firestore.rules`)
- **Zero-Trust Default Deny:** `match /{document=**} { allow read, write: if false; }`
- **Verified Email Requirement:** Creating/updating social documents (`workhard_user_emails`, `workhard_friend_requests`, `workhard_room_invites`, `workhard_rooms`) requires `request.auth.token.email_verified == true` and `blocked != true`.
- **Anti-Spam Write Cooldown:** `workhard_users/{uid}` enforces `request.time >= resource.data.updatedAt + duration.value(30, 's')` and `updatedAt == request.time`, preventing automated ping/write-flooding attacks.
- **No Email Scraping:** `workhard_user_emails` strictly denies `list` queries (`allow list: if false`).
- **Payload-Bombing & DoS Bounds:** Every writable collection enforces strict max string lengths (`validStr(val, maxLen)`) and array/number caps (`rooms <= 40`, `friends <= 200`, `ownedItems <= 150`, `memberUids <= 8` for Office / `<= 36` for Premium Office).
- **Sole-Admin Isolation:** Admin actions (`list` all users, `delete`, `block`, `grantGold`) are strictly locked to UID `mgAKByjIySNJNdk6qfOJVuzDPpd2` + `email_verified == true`. Normal users can never modify `plan`, `goldExpiresAt`, or `blocked`.

## 2. Client Anti-Spam & Input Sanitization (`src/lib/security.ts`)
- Sliding-window rate limiting on login/register (`6/min`), friend email search (`12/min`), and room invitations (`10/min`).
- Control-character and zero-width Unicode spoofing sanitizer (`sanitizePlainText`, `sanitizeEmailInput`).

## 3. HTTP Security Headers & Strict CSP (`vercel.json`)
- Strict `Content-Security-Policy` blocking inline/external script injection and unauthorized origins (`object-src 'none'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`).
- `HSTS (preload)`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.

## 4. Firebase App Check Ready (`src/lib/firebase/appCheck.ts`)
- Supports **Firebase App Check (reCAPTCHA v3)** automatically when `VITE_FIREBASE_APPCHECK_SITE_KEY` is added in Vercel Environment Variables and enforced in Firebase Console → App Check.

## 5. Edge DDoS & Quota Protection (Recommended Cloud Controls)
1. **Vercel Firewall / Attack Challenge Mode:** Already built into Vercel Edge Network; enable Attack Challenge Mode under Vercel Project → Security → Firewall if under volumetric DDoS.
2. **Firebase App Check Enforcement:** Enable reCAPTCHA v3 in Firebase Console → Build → App Check and add `VITE_FIREBASE_APPCHECK_SITE_KEY` to Vercel env vars.
3. **Firebase Auth Email Enumeration Protection:** Enabled by default in Firebase Auth → Settings → User actions.
4. **Google Cloud Budget Alert:** Set a monthly budget alert (e.g., $5 / $10) in Google Cloud Billing so unexpected traffic spikes alert you immediately.

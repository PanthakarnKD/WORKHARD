# Firebase demo data and avatars

The profile editor offers six illustrated animal avatars. A selected personal JPEG, PNG or WebP up to 5 MB is uploaded to Firebase Storage when saved. The download link and profile selection are stored on this device. The app does not yet synchronize account profiles across devices.

The **Admin preview** page at `/admin-preview` reads only synthetic records from the latest `workhard_demo_sets` dataset. It supports searching the sample names and shows their membership plans and expiry dates. It does not manage real accounts.

To request a new synthetic dataset with the local web configuration, run

```powershell
node --env-file=.env.local scripts/seed-demo.mjs
```

The script creates a new dataset with five fictional members. The request uses the Firebase client SDK and requires the project to permit the operation. A previous attempt returned `PERMISSION_DENIED`, so no successful seed has been verified. Have the project administrator arrange an approved data import or backend integration before retrying.

Real member administration, account login and cloud synchronization require a separate authenticated backend integration. No administrative access to real member records is implemented here.

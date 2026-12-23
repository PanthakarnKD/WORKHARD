# WORKHARD Security Notes & Recommended Firebase Rules

## What was checked and hardened in this repo

- **Secrets & Git hygiene**: `.env.local` is ignored by `.gitignore` and not tracked in Git. Only public `VITE_FIREBASE_*` web config keys are present (no service account or private keys).
- **HTTP security headers**: Added `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security` in `vercel.json`.
- **URL & XSS hardening**: Restricted profile photo URLs and task attachment URLs to `https://` (`src/lib/validation.ts`), added `rel="noopener noreferrer"` on external attachment links, and verified there is no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function`.
- **Upload & path validation**:
  - Profile avatars: JPEG/PNG/WebP only, max 5 MB, validated `profileId` path segment.
  - Task attachments: max 10 MB, blocks HTML/SVG/JS/executable MIME types and extensions, validated `workspaceId` and task ID path segments.
- **Runtime schema validation**: Validated Firestore activity logs and tasks with `safeParse` so malformed records are skipped instead of crashing the UI.
- **Dependency audit**: `npm audit --omit=dev` reported `0 vulnerabilities`.

## Important remaining risk (requires Firebase Console + Auth)

Online login (Firebase Authentication) is **not implemented yet**. Currently:

1. `workspaceId` (`WH-...`) and `plan` (`member` / `gold`) are stored in browser `localStorage` and passed directly from the client to Firestore/Storage.
2. Client-side limits (`personalTaskLimits`, `demoLimits`) can be bypassed from browser DevTools until enforced server-side.
3. If your Firebase project uses open "test mode" rules, anyone on the internet with the public web config can read/write/delete all documents and uploaded files.

### Recommended baseline rules (after adding Firebase Authentication)

Apply rules in **Firebase Console → Firestore Database → Rules**:

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /workhard_meta/connection {
      allow get: if true;
      allow list, write: if false;
    }

    match /workhard_demo_sets/{setId} {
      allow read: if request.auth != null;
      allow write: if false;
      match /members/{memberId} {
        allow read: if request.auth != null;
        allow write: if false;
      }
    }

    match /workhard_task_tracking/{workspaceId} {
      allow read, write: if request.auth != null && request.auth.uid == workspaceId;
      match /tasks/{taskId} {
        allow read, write: if request.auth != null && request.auth.uid == workspaceId;
        match /activity/{activityId} {
          allow read, create: if request.auth != null && request.auth.uid == workspaceId;
          allow update, delete: if false;
        }
      }
    }

    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

Apply rules in **Firebase Console → Storage → Rules**:

```text
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /workhard-demo-avatars/{profileId}/{fileName} {
      allow read: if request.auth != null;
      allow write: if request.auth != null
        && request.auth.uid == profileId
        && request.resource.size < 5 * 1024 * 1024
        && request.resource.contentType.matches('image/(jpeg|png|webp)');
    }

    match /workhard-task-files/{workspaceId}/{fileName} {
      allow read: if request.auth != null && request.auth.uid == workspaceId;
      allow write: if request.auth != null
        && request.auth.uid == workspaceId
        && request.resource.size < 10 * 1024 * 1024
        && !request.resource.contentType.matches('(text/html|image/svg\\+xml|application/javascript|text/javascript|application/xhtml\\+xml|application/x-msdownload|application/x-sh|application/x-bat|application/x-php)');
    }

    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

> Note: Until Firebase Auth is wired up and `workspaceId` uses `request.auth.uid`, do **not** put sensitive or real customer data into the current unauthenticated Firestore collections.

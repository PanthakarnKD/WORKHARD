# WORKHARD

WORKHARD START

WORKHARD is a task tracking SaaS foundation for small teams. The responsive shell supports Thai and English with a saved language preference. Workspace data and account features are not connected yet.

## Local development

Install Node.js and run the following commands from the project directory.

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

Open the URL printed by Vite. The default port is 5173.

## Checks

```sh
npm run typecheck
npm run lint
npm run test
npm run build
node scripts/smoke.mjs
```

The smoke test starts a temporary Vite server on port 5174 and checks the application response.

## Current status

For Vercel and Git deployment preparation, see [DEPLOYMENT.md](DEPLOYMENT.md).

For Firebase setup and the connection test, see [FIREBASE_SETUP.md](FIREBASE_SETUP.md). The database page is available at `/database`.

The frontend foundation uses React, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router and TanStack Query. Firebase integration requires the project's web application configuration. No live workspace data is included.

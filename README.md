# Tender Management – Prototype

Clickable prototype of the Readiness Library, AI tender bot and Tender Management Database. Sample data only; no backend.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 and pick a demo role.

## Structure

- `app/page.tsx` – sign-in (demo role picker)
- `app/(app)/` – all screens inside the shell (top bar + side menu)
- `components/` – shared UI (AppShell, RoleProvider, Icon)
- `lib/roles.ts` – roles and the role-based menu
- `data/` – mock JSON (step 2)

## Deploy

Push to GitHub, then import the repo in Vercel (Add New → Project). Default settings work.

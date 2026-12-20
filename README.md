# Tender Management – Prototype

Clickable prototype of the Readiness Library, AI tender bot and Tender Management Database.
Sample data only: no real tenders, clients or staff, and no backend. The live system is built on
Microsoft Power Platform (Power Apps, Power Automate, SharePoint, Dataverse) with Azure Functions
and Azure OpenAI.

## Demo logins

| Step | Role | Login ID | Password |
|---|---|---|---|
| 1, 7 | Framework Owner (ETP) | owner@demo.local | Owner@123 |
| 2, 4 | Bid Manager | analyst@demo.local | Analyst@123 |
| 3 | Functional Leads | committee@demo.local | Committee@123 |
| 5 | Bid Sponsor | staff@demo.local | Staff@123 |
| 6 | ITM / FM-CP&T | itsecurity@demo.local | Security@123 |

Follow the "Demo walkthrough" on the sign-in page. Click "i" on any screen for step-by-step help.
Demo actions (decisions, submissions, access requests) are kept in the browser tab until it is closed.

## Password protection (Vercel)

1. Vercel → your project → Settings → Environment Variables.
2. Add `PROTOTYPE_PASSWORD` (the password you give the client) and, optionally, `PROTOTYPE_USER` (default `client`).
3. Deployments → latest → ⋯ → Redeploy.

Visitors then see the browser's sign-in box before the site opens. Without the variable the site is open.

## Run locally

```bash
npm install
npm run dev
```

## Structure

- `app/page.tsx` – sign-in and demo walkthrough
- `app/(app)/…` – all screens
- `components/` – shell, help panel, section guides, requirement tags
- `lib/requirements.ts` – client requirements and coverage (`BUILT_UP_TO`)
- `lib/help.ts` – all help text
- `lib/data.ts`, `data/*.json` – sample data
- `lib/demoState.ts` – demo actions shared between screens
- `middleware.ts` – password protection

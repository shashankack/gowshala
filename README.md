# Gowshala

Farm operations platform: **Vercel UI** + **Cloudflare Worker API** (D1 + R2).

| App | Path | Deploy |
|-----|------|--------|
| UI | [`web/`](web/) | Vercel |
| API | root `src/` | Cloudflare Workers |

The worker serves JSON only (`/api/v1/*`). Pages live in `web/`.

## Local development

```bash
pnpm install
cp .dev.vars.example .dev.vars          # set SESSION_SECRET
cp web/.env.example web/.env.local

# Terminal 1 — API (http://127.0.0.1:8787)
pnpm dev:api
# If Windows blocks workerd.exe:
pnpm dev:api:remote

# Terminal 2 — UI (http://localhost:3000)
pnpm dev:web
```

Point `API_BASE_URL` and `NEXT_PUBLIC_API_BASE_URL` in `web/.env.local` at `http://127.0.0.1:8787`.

### Demo accounts (after `pnpm db:seed:demo`)

PIN `123456` for every staff account.

- Admin: `admin@gowshala.local` / `Admin123!`
- Supervisor: `SUP001` or `9811100111` (Suresh)
- Employees: `EMP001` Ramesh, `EMP002` Paras, `EMP003` Santosh

## API

JSON under `/api/v1/*`: auth, owner, worker, tasks, cows, employees, milk, finance, locations, reports, audit, proofs, media, health. The Vercel app holds the session cookie and calls the worker with a Bearer token.

## Database

Cloudflare **D1** + **R2**. Schema changes go through `pnpm db:generate`, then `pnpm db:migrate:local` or `pnpm db:migrate:remote`.

# Gowshala

Farm operations platform: **Vercel UI** + **Cloudflare Worker API** (D1 + R2).

## Apps

| App | Path | Deploy |
|-----|------|--------|
| UI | [`web/`](web/) | Vercel (`pnpm --filter @gowshala/web build`) |
| API | root (`src/`) | Cloudflare Workers (`pnpm deploy:api`) |

## Local development

```bash
# Terminal 1 — API
# Prefer local vinext if workerd is allowed on your machine:
pnpm dev:api

# If Windows Smart App Control blocks workerd.exe (spawn UNKNOWN), use remote mode:
pnpm dev:api:remote
# → http://127.0.0.1:8787 (Worker runs on Cloudflare; local proxy)

# Terminal 2 — UI
cp web/.env.example web/.env.local   # if needed
pnpm install
pnpm dev:web
```

Open `http://localhost:3000`. Point `API_BASE_URL` in `web/.env.local` at `http://127.0.0.1:8787` when using `dev:api:remote`.

### Demo accounts (after `pnpm db:seed:local`)

- Admin: `admin@gowshala.local` / `Admin123!`
- Worker: `9876543210` or `EMP001` / PIN `123456`

## API surface

Versioned JSON under `/api/v1/*` (auth, owner, worker, tasks, cows, employees, milk, finance, locations, reports, audit, proofs, media, health). Session auth accepts **Bearer** token (Vercel BFF) or cookie.

## Database / media

Unchanged: Cloudflare **D1** + **R2**. Seed/migrate with the existing `pnpm db:*` scripts.

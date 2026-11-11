# Gowshala Web (Vercel)

Next.js UI for Gowshala. Talks to the Cloudflare Worker API via `API_BASE_URL`.

## Setup

```bash
cp .env.example .env.local
# set API_BASE_URL to your local Worker (e.g. http://127.0.0.1:8787)
pnpm install
pnpm dev
```

## Deploy (Vercel)

1. Set Root Directory to `web`
2. Env vars:
   - `API_BASE_URL` — production Worker URL (no trailing slash)
   - `NEXT_PUBLIC_APP_URL` — this deployment URL
   - `NEXT_PUBLIC_API_BASE_URL` — same as API (optional; used if client ever calls Worker directly)
3. Add the Vercel origin to Worker `CORS_ORIGINS` in `wrangler.jsonc` / dashboard vars

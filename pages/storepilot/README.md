# Tillwise marketing site

Public SaaS marketing experience at **`/storepilot`** (URL kept for now; UI brand is Tillwise).

## Local

```bash
cd frontend && npm run dev
```

- Landing: http://localhost:3000/storepilot
- Plans anchor: http://localhost:3000/storepilot#plans

## Deploy

Ship with the same Next.js app as the storefront, or put a reverse-proxy / marketing host in front of `/storepilot` only. CTAs point at `/register?redirect=/onboarding` and `/login` on this origin.

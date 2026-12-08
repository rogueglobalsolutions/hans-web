# hans-web

Web apps for Hans Biomed. Both talk to `hans-mobile-api`.

| Folder            | What                         | Stack              | Deploys to (example)     |
| ----------------- | ---------------------------- | ------------------ | ------------------------ |
| `apps/admin`      | Back-office admin (staff)    | Vite + React SPA   | `admin.<domain>` (static) |
| `apps/store`      | Public online store          | Next.js 16         | `shop.<domain>` (Node)    |
| `packages/shared` | Shared TypeScript types      | TS source          | —                        |

The admin and the store are built and deployed separately, on separate subdomains, so
their cookies, sessions and code bundles never mix.

## Setup

```bash
npm install            # once, at the repo root (npm workspaces)
cp apps/store/.env.example apps/store/.env.local   # then fill in values
```

## Develop

```bash
npm run dev:admin      # http://localhost:5173
npm run dev:store      # http://localhost:3000
```

## Build

```bash
npm run build:admin    # → apps/admin/dist   (serve as static files)
npm run build:store    # → apps/store/.next  (run with `npm start -w store`, e.g. under pm2)
```

## Store security notes

- Customers sign in through a Server Action. The backend JWT is kept in an encrypted,
  httpOnly cookie (`SESSION_SECRET`); browser JavaScript never sees it.
- `API_URL` is server-only. The browser talks to the store, never to the backend directly.
- Only `USER` and `MED` accounts can sign in to the store. Staff use the admin site.
- The backend enforces roles on every request; the store's checks are an extra layer.

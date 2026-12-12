# Constro360

React + TypeScript + Redux Toolkit (RTK Query) construction-ops dashboard.

## Setup

```bash
npm install
npm run dev
```

Opens at http://localhost:5173.

## Connecting to your backend

Every module's RTK Query slice calls relative paths like
`/api/company/crm/leads`. In dev, Vite proxies `/api/*` to a backend —
by default `http://localhost:8000` (see `vite.config.ts`).

Point it at your real backend one of two ways:

```bash
# one-off
VITE_API_PROXY_TARGET=http://localhost:4000 npm run dev

# or create a .env file
echo "VITE_API_PROXY_TARGET=http://localhost:4000" > .env
```

In production, either serve the API from the same origin as the built
app, or put a reverse proxy (nginx, etc.) in front that forwards `/api`
to your backend.

## Login

`LoginPage` posts to `/api/auth/login`, then fetches
`/api/company/meta/feature-flags` and dispatches them into
`featureAccessSlice`. If your backend doesn't have these two endpoints
yet, sign-in won't complete — that's the one piece of backend surface
this frontend assumes exists.

## Scripts

- `npm run dev` — dev server
- `npm run build` — typecheck (`tsc -b`) + production build to `dist/`
- `npm run preview` — preview the production build locally
- `npm run lint` — ESLint

## Verified

This scaffold has been installed, typechecked (`tsc -b`, zero errors),
and built (`vite build`, succeeds) in the environment this was prepared
in. It has not been run against a live backend or opened in a browser —
do that next to confirm the actual UX end to end.

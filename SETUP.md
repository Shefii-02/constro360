# SETUP.md — Backend & Frontend Project Setup

This project ships as **application code**, not a full framework install
(no `vendor/`, `node_modules/`, or compiled framework boilerplate — those
don't belong in source control anyway). These steps generate the missing
framework shell and drop this code into it.

Requirements: PHP 8.2+, Composer, MySQL 8+ (or MariaDB 10.6+), Node 18+, npm.

---

## 1. Backend setup

### 1.1 Generate a real Laravel skeleton
```bash
composer create-project laravel/laravel backend
cd erp-backend
composer require laravel/sanctum
```

### 1.2 Copy this project's backend code in — **overwrite** the generated defaults
From the zip you downloaded, copy these into the new `erp-backend/` folder,
replacing what Laravel generated:
```
backend/app/          →  erp-backend/app/
backend/database/      →  erp-backend/database/
backend/routes/api.php →  erp-backend/routes/api.php
backend/bootstrap/providers.php → erp-backend/bootstrap/providers.php
backend/.env.example   →  erp-backend/.env.example
```
Leave everything else Laravel generated (`config/`, `public/`,
`resources/`, `bootstrap/app.php`, `artisan`) as-is.

### 1.3 Enable Sanctum's middleware
Laravel 11's `bootstrap/app.php` needs the API middleware group aware of
Sanctum for the `auth:sanctum` guard every route in this project uses.
Open `bootstrap/app.php` and inside `->withMiddleware(function (Middleware $middleware) { ... })` add:
```php
$middleware->api(prepend: [
    \Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful::class,
]);
```
(Not strictly required for pure Bearer-token API auth, but matches
standard Sanctum setup and avoids surprises later if session auth is
ever added.)

### 1.4 Configure the database
```bash
cp .env.example .env
php artisan key:generate
```
Edit `.env` — set `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` to match a
MySQL database you've created:
```bash
mysql -u root -p -e "CREATE DATABASE erp_construction CHARACTER SET utf8mb4;"
```

### 1.5 Migrate and seed
```bash
php artisan migrate
php artisan db:seed
```
The seeder (`database/seeders/DatabaseSeeder.php`) does two things that
are **required**, not optional, for anything to work:
- `ModuleFeatureSeeder` — populates `modules` and `module_features` with
  every code the routes actually reference, all enabled. Without this,
  every single feature-gated endpoint returns `403 feature_not_enabled`
  regardless of who's asking.
- `RoleUserSeeder` — creates two demo accounts (see TESTING.md) and
  assigns permissions so those accounts can actually call endpoints.

If you ever add a new module or route, re-run `php artisan db:seed
--class=ModuleFeatureSeeder` — it's idempotent (`updateOrCreate`), safe
to run repeatedly.

### 1.6 Run it
```bash
php artisan serve
```
Backend now listens on `http://localhost:8000`.

---

## 2. Frontend setup

### 2.1 Install dependencies
The `frontend/` folder from the zip already has `package.json`,
`vite.config.ts`, `tsconfig.json`, `tailwind.config.js`, `postcss.config.js`,
`index.html`, and `src/main.tsx`/`src/App.tsx` wired up — this one doesn't
need scaffolding from scratch like the backend did.
```bash
cd frontend
npm install
```

### 2.2 Run it
```bash
npm run dev
```
Frontend runs on `http://localhost:5173`. Its Vite dev server proxies
`/api/*` requests to `http://localhost:8000` (see `vite.config.ts`), so
the backend must be running (step 1.6) for anything to load.

### 2.3 Open it
Visit `http://localhost:5173` — you'll land on the login page
(`RequireAuth` redirects there since there's no token yet). Use one of
the seeded demo accounts:

| Email | Password | Access |
|---|---|---|
| `admin@demo.test` | `password` | Every permission — use this for the full walkthrough |
| `engineer@demo.test` | `password` | Labour + Mobile + view-only Project Execution only — use this to confirm gating actually blocks something |

---

## 3. Verifying the setup worked

```bash
# Backend health check — should return a JSON validation error (proves routing + Sanctum are wired), not a 500
curl -X POST http://localhost:8000/api/auth/login -H "Content-Type: application/json" -d '{}'

# Full login — should return a token
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@demo.test","password":"password"}'
```
If the second call returns `{"user": {...}, "token": "1|xxxx..."}`, the
backend, database, migrations, and seeders are all working. See
**TESTING.md** for the full module-by-module walkthrough with dummy data.

---

## 4. Common issues

| Symptom | Likely cause |
|---|---|
| Every request 403s with `feature_not_enabled` | Seeders didn't run, or ran against a different database than `.env` points to |
| `Class "App\Models\Role" not found` type errors | Composer autoloader stale — run `composer dump-autoload` |
| Frontend shows blank page, console errors about modules | `npm install` didn't complete, or a module's `index.ts` barrel export doesn't match what `App.tsx` imports — re-check after modifying any module |
| Login succeeds but every page shows "isn't available on your current plan or role" | Feature-flags fetch failed or wasn't dispatched — check the Network tab for `/api/company/meta/feature-flags` |
| CORS errors in browser console | Confirm you're hitting the frontend via `http://localhost:5173` (which proxies `/api`), not calling `http://localhost:8000` directly from the browser |

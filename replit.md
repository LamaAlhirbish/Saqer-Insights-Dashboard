# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   └── api-server/         # Express API server
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts, run via `pnpm --filter @workspace/scripts run <script>`
├── pnpm-workspace.yaml     # pnpm workspace (artifacts/*, lib/*, lib/integrations/*, scripts)
├── tsconfig.base.json      # Shared TS options (composite, bundler resolution, es2022)
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS (with credentials), cookie-parser, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers; `src/routes/health.ts` exposes `GET /health`; `src/routes/auth.ts` exposes auth endpoints
- **Auth routes** (`/api/auth/*`):
  - `POST /api/auth/login` — authenticates with bcrypt, returns JWT in HTTP-only cookie
  - `POST /api/auth/logout` — clears auth cookie
  - `GET /api/auth/me` — returns current user profile with authorized teams
  - `POST /api/auth/forgot-password` — generates reset token, sends email (or logs link in dev)
  - `POST /api/auth/reset-password` — validates token, updates password hash
- **Auth middleware** (`src/middleware/auth.ts`): JWT verification, attaches `req.user` with `AuthUser` (id, email, fullName, role, isAdmin, authorizedTeamIds, authorizedTeamNames). Applied to all `/dashboard` routes.
- **Security**: Password reset tokens are hashed (SHA-256) before storage; inactive accounts are rejected at login.
- **Seed script** (`src/seed.ts`): Seeds sections, teams, users with bcrypt-hashed passwords, and team access. Run: `pnpm --filter @workspace/api-server exec tsx src/seed.ts`
- Depends on: `@workspace/db`, `@workspace/api-zod`, `bcryptjs`, `jsonwebtoken`, `nodemailer`, `cookie-parser`
- `pnpm --filter @workspace/api-server run dev` — run the dev server
- `pnpm --filter @workspace/api-server run build` — production esbuild bundle (`dist/index.cjs`)
- Build bundles an allowlist of deps and externalizes the rest
- **Environment variables**: `JWT_SECRET` (required in production), `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `APP_URL`

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Exports a Drizzle client instance and schema models.

- `src/index.ts` — creates a `Pool` + Drizzle instance, exports schema
- `src/schema/index.ts` — all table definitions: sections, teams, escalation_levels, email_statuses, priorities, sla_levels, categories, email_groups, sla_email_groups, users, user_team_access, email_records, email_journey_steps, password_reset_tokens
- **Table exports**: `users`, `teams`, `sections`, `userTeamAccess`, `passwordResetTokens`, `emailRecords`, `emailJourneySteps`, `escalationLevels`, `emailStatuses`, `priorities`, `slaLevels`, `categories`, `emailGroups`, `slaEmailGroups`
- **Test accounts** (seeded): admin@saqer.ai/admin123 (admin, all teams), crm@saqer.ai/user123 (CRM only), apim@saqer.ai/user123 (APIM only)
- `src/views.ts` — creates database views: v_team_overview, v_dashboard_kpis, v_email_volume_trend, v_emails_by_escalation, v_delayed_by_category, v_needs_attention, v_sla_warning
- `drizzle.config.ts` — Drizzle Kit config (requires `DATABASE_URL`, automatically provided by Replit)
- Exports: `.` (pool, db, schema), `./schema` (schema only)
- Dependencies: bcryptjs for password hashing

Production migrations are handled by Replit when publishing. In development, we just use `pnpm --filter @workspace/db run push`, and we fallback to `pnpm --filter @workspace/db run push-force`. Seed: `pnpm --filter @workspace/db run seed`. Views: `pnpm --filter @workspace/db run views`.

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`). Running codegen produces output into two sibling packages:

1. `lib/api-client-react/src/generated/` — React Query hooks + fetch client
2. `lib/api-zod/src/generated/` — Zod schemas

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec (e.g. `HealthCheckResponse`). Used by `api-server` for response validation.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec (e.g. `useHealthCheck`, `healthCheck`).

### `artifacts/saqer-dashboard` (`@workspace/saqer-dashboard`)

React + Vite dashboard for Saqer AI mailbox management. Uses Tailwind CSS, Framer Motion, and TanStack Table/Query.

- **Pages**:
  - `/` — Team Overview page (`src/pages/Overview.tsx`) — shows 3 team cards (CRM, APIM, ePayment) sorted by criticality
  - `/dashboard` — Main dashboard (`src/pages/Dashboard.tsx`) — KPI cards, charts, operations table, AI insights
  - `/email/:id` — Email detail (`src/pages/EmailDetail.tsx`) — metadata grid with Escalation Level field + Email Journey flow chart
  - `/login` — Login page
  - `/forgot-password` — Forgot password page
  - `/reset-password` — Reset password page (with token query param)
- **Auth**: `src/contexts/AuthContext.tsx` provides `useAuth()` hook (user, login, logout, isLoading). `src/components/ProtectedRoute.tsx` redirects to `/login` if unauthenticated.
- **Key files**:
  - `src/lib/mock-data.ts` — All mock data including `TeamSummary`, `ExtendedEmailRecord` (with `escalationLevel` and `journey` fields)
  - `src/contexts/FilterContext.tsx` — Global filter state (team, category, priority, etc.)
  - `src/contexts/AuthContext.tsx` — Auth state, login/logout functions
  - `src/components/layout/AppLayout.tsx` — Header with clickable logo/title (navigates to `/`), filter bar, search
  - `src/components/email/EmailJourney.tsx` — Horizontal/vertical flow chart for email journey steps with bottleneck detection
  - `src/components/dashboard/OperationsTable.tsx` — Email operations table with clickable rows and `dir="auto"` for Arabic text
- **Arabic support**: Uses `dir="auto"` on text cells and explicit RTL detection for Arabic content in email detail
- **Responsive**: Uses Tailwind responsive prefixes; cards stack vertically on mobile, filter bar wraps, journey chart switches to vertical layout

### `scripts` (`@workspace/scripts`)

Utility scripts package. Each script is a `.ts` file in `src/` with a corresponding npm script in `package.json`. Run scripts via `pnpm --filter @workspace/scripts run <script>`. Scripts can import any workspace package (e.g., `@workspace/db`) by adding it as a dependency in `scripts/package.json`.

# ForensiDrive — Frontend Architecture

Code organisation, the data/contract layers, and the path from mock to live API.
Pairs with `design-system.md` and `information-architecture.md`.

---

## 1. Stack

| Concern | Choice | Version |
|---|---|---|
| Framework | Next.js (App Router) | 15.5.x |
| UI runtime | React | 19.1 |
| Language | TypeScript (`strict`, `noUncheckedIndexedAccess`) | 5.7 |
| Styling | Tailwind CSS v4 (`@theme`) | 4.x |
| Component base | Radix primitives + hand-authored shadcn-style wrappers | — |
| Server state | TanStack Query | 5.x |
| Tables | TanStack Table (headless) | 8.x |
| Client state | Zustand (+ `persist`) | 5.x |
| Schema / contract | Zod | 3.x |
| Charts | Recharts | 2.x |
| Icons | lucide-react | — |

> `next` is pinned to a patched 15.5.x (CVE-2025-66478 affected ≤ 15.4.x).

---

## 2. Directory layout

```
src/
├── app/                         Next.js App Router
│   ├── layout.tsx               <html dir="rtl" lang="ar"> + <AppProviders>
│   ├── globals.css              design tokens (@theme) + base + simulation surface
│   ├── page.tsx                 → redirect /dashboard
│   └── (app)/                   authenticated shell group
│       ├── layout.tsx           <AppShell>
│       ├── dashboard/…          route stubs (Phase 1) — one per nav item
│       ├── claims/[claimId]/…
│       ├── investigations/[caseId]/…
│       ├── evidence/[evidenceId]/…
│       └── system/             live component gallery (internal)
│
├── components/
│   ├── ui/                       presentation primitives (Radix wrappers) — no domain knowledge
│   ├── primitives/               app-level presentation (TechnicalValue, StatCard, QueryBoundary…)
│   ├── domain/                   ForensiDrive-specific, contract-typed, data-source-agnostic
│   └── shell/                    AppShell, sidebar, header, toggles, breadcrumbs
│
├── domain/                       THE API CONTRACT
│   ├── schemas/*.ts              Zod schemas + inferred types (common, risk, vehicle,
│   │                             accident, claim, evidence, alert, entity, activity,
│   │                             investigation, scenario, dashboard)
│   └── index.ts                  public surface — import from "@/domain"
│
├── api/                          integration layer
│   ├── data-source.ts            DATA_SOURCE = "mock" | "live" (env)
│   ├── client.ts                 http.{get,post,patch,delete} — error normalisation,
│   │                             dev-time response validation against schemas
│   ├── query-keys.ts             qk.* factory (single source of cache keys)
│   ├── services/index.ts         per-domain service objects: isMock() ? mock : http.*<T>
│   └── hooks/                     TanStack Query hooks — the ONLY thing components call
│
├── mocks/                        ISOLATED — deleted/ignored when live
│   ├── lib.ts                    paginate / filter / sort / latency helpers, MOCK_NOW anchor
│   ├── data/*.ts                 fixtures shaped EXACTLY to the contract
│   └── handlers.ts               mock implementations of every service call
│
├── stores/                       Zustand
│   ├── case-context.ts           active case scope (DFIR-IRIS pattern), persisted
│   └── ui.ts                     theme / density / locale / sidebar, persisted
│
├── lib/
│   ├── utils.ts                  cn(), copyToClipboard()
│   ├── format.ts                 dates / money / bytes / relative time (ar-SA-u-nu-latn)
│   ├── constants/               navigation, severity (rule-level map), status, risk
│   └── i18n/                     config, dictionaries (ar/en), <I18nProvider>, useI18n
│
└── providers/                    QueryProvider, ThemeProvider, I18nProvider, TooltipProvider
```

### Layering rule (enforced by review)

```
components/domain  ─uses→  components/primitives, components/ui, domain (types), lib
components (any)   ─uses→  api/hooks           ✅
components (any)   ─uses→  api/services, api/client, mocks   ❌ never
api/hooks          ─uses→  api/services
api/services       ─uses→  api/client (live)  OR  mocks/handlers (mock)
mocks/*            ─uses→  domain (types)      ✅   never imported by components in prod paths
```

Components are **data-source-agnostic**: they take typed props or call a hook.
Swapping mock → live touches only `api/`.

---

## 3. The contract layer (`src/domain`)

Every wire shape is a Zod schema; the TS type is `z.infer`. Rationale:

1. **One definition** for the type, the runtime guard and the documentation.
2. `client.ts` validates live responses against the schema in development and
   logs a formatted diff on mismatch — backend drift fails loudly, not silently.
3. Mock fixtures are authored to satisfy the same schemas (some are `.parse()`d
   in `handlers.ts` / `dashboard.ts` as a self-check).

Key contract types: `Claim` / `ClaimListItem`, `Investigation` / `Finding` /
`CaseTask`, `Evidence` / `ChainOfCustodyEntry`, `WazuhAlert`, `Entity` /
`EntityRelationship`, `TimelineEvent`, `AuditLogEntry`, `Note`, `RiskScore` /
`RiskFactor`, `Scenario` / `ScenarioInputs` / `ScenarioResult`,
`DashboardSummary`, plus shared `Paginated<T>`, `ListParams`, `Money`,
`Severity`, `CaseStatus`, `ClaimStatus`, `IntegrityStatus`, `Priority`.

### List/query convention

`ListParams` = `{ page, pageSize, sort, order, q, filters }`.
Responses come back as `Paginated<T>` = `{ items, page, pageSize, total, totalPages }`.

---

## 4. Data flow

```
Component
  └─ useClaim(id)                         src/api/hooks/use-claims.ts
       └─ claimsService.get(id)           src/api/services/index.ts
            ├─ isMock()  → mock.getClaim(id)      src/mocks/handlers.ts → src/mocks/data/claims.ts
            └─ live      → http.get<Claim>(`/claims/${id}`)   src/api/client.ts → backend
```

- **Query keys**: always from `qk.*`. Mutations invalidate the relevant
  `qk.<area>.all` prefix.
- **Loading / error / empty**: wrap the render in `<QueryBoundary query={q}>`.
- **Pagination**: hooks pass `placeholderData: keepPreviousData` so the table
  doesn't flash on page change.
- **Nav badges**: `useNavCounts()` derives counts from `/api/dashboard/summary`
  every 120s in live mode.

### Switching to the live backend

1. Implement the REST endpoints listed in `src/api/services/index.ts`
   (`http.get<T>(path)` — the generic is the response contract).
2. Set `NEXT_PUBLIC_DATA_SOURCE=live` and `NEXT_PUBLIC_AUTOTRACE_API_BASE_URL=…`.
3. Delete `src/mocks/` (or leave it for tests/storybook).
4. No hook or component changes.

Auth is expected to be cookie/session based (`credentials: "include"` is already
set); a 401 interceptor + redirect is the first task of the integration phase.

---

## 5. RTL / i18n implementation

- `<html dir>` / `lang` set from `DEFAULT_LOCALE` in the root layout;
  `LocaleToggle` flips `document.dir` + i18n context + persisted preference at
  runtime. (A future `[locale]` route segment / `next-intl` migration keeps the
  same `useI18n()` call sites.)
- Components use **logical properties only** (`ms/me`, `ps/pe`, `start/end`,
  `border-s/e`, `text-start`). No `left`/`right`.
- Direction-encoding icons: `rtl:rotate-180` / `rtl:-scale-x-100`.
- `<TechnicalValue>` is the single LTR-isolation mechanism (see design-system §3).
- Numbers/dates: `src/lib/format.ts`, Latin digits in Arabic locale.
- Domain vocabulary carries `labelAr` + `labelEn` in `lib/constants/*`; only UI
  chrome strings live in `lib/i18n/dictionaries.ts`.

---

## 6. Theming

- `.dark` class on `<html>`, applied by `ThemeProvider` from the persisted
  `theme` preference (`light` | `dark` | `system`, `system` watches
  `prefers-color-scheme`).
- `data-density` attribute (`comfortable` | `compact`) for table/control
  tightening.
- All colour is CSS variables → Recharts reads `var(--color-*)` so charts follow
  the theme with zero JS.

---

## 7. State ownership

| State | Home | Persisted |
|---|---|---|
| Server data (claims, cases, alerts, …) | TanStack Query cache | no (gc 5 min) |
| Active case context | `useCaseContext` (Zustand) | localStorage |
| Theme / density / locale / sidebar collapsed | `useUiStore` (Zustand) | localStorage |
| Table page / sort / filters | URL search params (per screen) | via URL |
| Ephemeral UI (open sheet, expanded row) | local `useState` | no |

---

## 8. Performance

- `optimizePackageImports` for `lucide-react` + `recharts`.
- Recharts is only loaded on screens that chart (dashboard, scenario lab,
  vehicle detail, `/system`).
- Server Components by default; `"use client"` only where interactivity or
  hooks require it (most `domain/*` are client because of `useI18n`).
- Tables virtualise above ~100 rows (TanStack Virtual — integration phase).

---

## 9. Testing strategy (next phase)

| Layer | Tool | What |
|---|---|---|
| Schemas | Vitest | fixtures `.parse()` clean; boundary values for `severityFromRuleLevel`, `riskBandFromScore` |
| Domain components | Vitest + Testing Library | render per status/severity, RTL + LTR snapshot, `TechnicalValue` stays `dir="ltr"` |
| Hooks | Vitest + QueryClient wrapper | mock service, assert cache keys + invalidation |
| Flows | Playwright | claim triage → open case → add finding → generate report; both directions; mobile/tablet/desktop |
| a11y | axe in Playwright | every route |

---

## 10. Commands

```bash
npm run dev         # http://localhost:3000  (NEXT_PUBLIC_DATA_SOURCE=mock)
npm run build       # production build + type check + lint
npm run typecheck   # tsc --noEmit
npm run lint        # next lint
```

`cp .env.example .env.local` before first run. `/system` renders every domain
component with mock data.

---

## 11. Phase status

**Phase 1 (done)**: stack, tokens, RTL strategy, contract schemas, mock data,
service + hook layer, Zustand stores, UI primitives, domain components, app
shell, `/system` gallery.

**Phase 2 (done)**: all nine product page groups assembled —
1. Claim Workspace (`/claims/[claimId]`) — `ClaimSummary` + explainable `RiskScore`
   + 7 tabs + actions (recompute risk / assign investigator / open investigation).
2. Investigation Workspace (`/investigations/[caseId]`) — `CaseSummary` + 9 tabs +
   the 7 primary actions as dialogs (add evidence · add finding · link alert ·
   assign analyst · escalate · change status w/ transition graph · generate report).
3. Dashboard — 4 KPIs + fraud-risk overview + high-risk claims + latest alerts +
   fraud-type distribution + activity feed.
4. Wazuh Alerts — severity summary + facet filters + `DataTable` + inspector
   (normalized fields + raw event + MITRE) + link-to-case.
5. Evidence — list + detail (`EvidenceSummary` + `ChainOfCustodyTimeline` +
   re-verify + prominent integrity-failure banner).
6. Claims / Investigations / Vehicles / Accidents lists — one `DataTable` +
   `useTableQuery` (URL-param state) + shared `*Columns` factories.
7. Scenario Lab — input form → `SimulationBanner` output (simulated `RiskScore`
   + recommendation + narrative), entire surface hatched + tagged محاكاة.
8. Reports (list, metadata) · Users & Roles (list + assign-role + RBAC matrix).
9. Bearer-token auth (`src/api/auth-token.ts`, `use-auth`, `/login`, `AuthGate`) —
   active only in `live` mode; `mock` mode needs no login.

### Live integration layer (`src/api`)

`wire.ts` — Zod schemas mirroring `openapi/openapi.yaml` exactly.
`mappers.ts` — pure `wire → domain` projections (SCREAMING_SNAKE → lowercase,
`RiskAssessment → RiskScore`, thin `ClaimDetail → Claim`, etc.).
`client.ts` — attaches `Authorization: Bearer`, generates `Idempotency-Key` for
every mutation, forwards `If-Match` for investigation transitions, clears the
session + emits `forensidrive:auth-expired` on 401.
`services/index.ts` — each function: `isMock() ? mockHandler() : fetch → parse →
map`. Component-facing types never change.

### Live contract gaps (mock-only until the backend adds them)

| Need | Live status | Frontend behaviour |
|---|---|---|
| Vehicle / accident **detail** | no endpoint | `notInLiveContract` error; list works (opaque objects mapped defensively) |
| `/entities`, entity graph | no endpoint | empty result in live; full in mock |
| Investigation **tasks** | no endpoint | empty in live |
| Claim sub-resources (evidence/alerts/notes/audit/entities) | only via linked investigation | service resolves `claim → linkedInvestigationId → investigation/{id}/…` |
| Alert **triage status**, single-alert GET | not in `WazuhAlert` | status defaults to `"new"`; single alert found by scanning a page |
| Alert **severity breakdown** | no endpoint | computed client-side from a 100-row page |
| Report **generation** | list only | "Generate report" records intent + toast; no create call |
| Rich `Claim` fields (VIN, plate, policyholder name, coverage, location, dates) | not in `ClaimDetail` | schema fields made optional; UI degrades to "—"; mock still supplies all |
| Users directory for actor names | `/users` opaque | `acquiredBy` / `ownerId` render as placeholder `UserRef` until resolved |

Switching `NEXT_PUBLIC_DATA_SOURCE=live` requires the AutoTrace backend to be
reachable from the frontend machine at `NEXT_PUBLIC_AUTOTRACE_API_BASE_URL`.
Start by verifying `GET /api/health`; if that fails, resolve VM routing,
listener binding, port `8000`, or CORS before debugging frontend code. No
component or hook edit is needed.

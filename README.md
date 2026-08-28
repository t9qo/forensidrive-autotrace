# ForensiDrive

**منصة التحقيق الجنائي للمركبات وكشف احتيال التأمين**

Enterprise platform for vehicle-incident investigation, digital forensics and
insurance-fraud detection, with Wazuh security-telemetry integration. Arabic-first
(RTL), English as a first-class toggle.

---

## Status: Phase 1 — frontend + backend architecture foundation

This repository contains the frontend foundation plus the architecture-first
backend baseline for the Claim → Risk → Investigation → Evidence → Wazuh →
Timeline vertical slice. The backend baseline includes a versioned OpenAPI
contract, PostgreSQL schema, resource-aware RBAC, lifecycle rules, evidence
integrity primitives, deterministic fraud scoring, Wazuh normalization and
tests. HTTP/storage/database adapters remain the next implementation phase.

## Quick start

```bash
npm install
cp .env.example .env.local      # NEXT_PUBLIC_DATA_SOURCE=mock
npm run dev                     # http://localhost:3000
```

- `/dashboard` … `/settings` — navigable route stubs (each documents its
  intended layout and the components ready to build it).
- **`/system`** — live gallery of every domain component with mock data.

```bash
npm run build       # production build (type check + lint) — currently green
npm run typecheck
npm run lint
npm test
npm run openapi:validate
npm run db:migrate  # requires DATABASE_URL
```

## Documentation

| Doc | Contents |
|---|---|
| [`docs/design-system.md`](docs/design-system.md) | UI audit, design tokens, typography, spacing, radius, shadow, semantic status colours, RTL/LTR strategy, component inventory, simulation treatment |
| [`docs/information-architecture.md`](docs/information-architecture.md) | Mental model, navigation architecture, wireframe for every major page, domain entity relationships, cross-cutting UX rules |
| [`docs/frontend-architecture.md`](docs/frontend-architecture.md) | Stack, directory layout, the contract layer, data flow, mock→live path, state ownership, testing strategy, Phase 2 plan |
| [`docs/backend-architecture.md`](docs/backend-architecture.md) | Backend boundaries, workflow, lifecycle, security and research decisions |
| [`docs/domain-model.md`](docs/domain-model.md) | Aggregates, relationships, invariants and command-oriented API |
| [`docs/rbac-matrix.md`](docs/rbac-matrix.md) | Role permissions and resource-level authorization rules |
| [`docs/evidence-integrity.md`](docs/evidence-integrity.md) | Evidence acquisition, SHA-256 verification and custody guarantees |
| [`docs/wazuh-integration.md`](docs/wazuh-integration.md) | Adapter, normalization, idempotency and correlation design |
| [`docs/risk-scoring.md`](docs/risk-scoring.md) | Deterministic v1 fraud rules and score bands |
| [`docs/test-strategy.md`](docs/test-strategy.md) | Unit, integration, contract, security and end-to-end test plan |
| [`docs/backend-runtime.md`](docs/backend-runtime.md) | Phase 2 setup, runtime modules, security behavior and remaining boundaries |
| [`docs/api-changelog.md`](docs/api-changelog.md) | Additive and compatibility-related API contract changes |

Backend contracts and schema:

- `openapi/openapi.yaml` is the normative versioned API contract and contains
  examples for dashboard, claim, investigation, evidence, Wazuh, timeline, risk
  and scenario results.
- `database/001_initial.sql` is the PostgreSQL 16 baseline with append-only
  custody/audit enforcement.
- `src/server` contains the executable domain and application specification.

## Key conventions

- **Technical values** (VIN, IP, hash, URL, Wazuh rule id, Case/Claim/Evidence
  ids) always render LTR + monospace + copyable via `<TechnicalValue>` — the
  single mechanism. Never hand-set `dir` on a value.
- **Status colour** is never hard-coded: `src/lib/constants/status.ts` +
  `severity.ts` are the only sources. Semantics: green = normal/verified/closed,
  orange = review/pending/medium, red = high risk / integrity failure, blue =
  interaction/selection.
- **Risk scores** are always shown with their contributing factors
  (`<RiskScore>`) — never a bare number.
- **Simulations** (Scenario Lab) are visually unmistakable: hatched surface +
  `SimulationBanner`; a promoted scenario becomes a real `Finding`.
- Components call **hooks only** (`src/api/hooks`); they never import
  `mocks/` or `api/client` directly. Mock → live is a one-line env change.

## Data source

`NEXT_PUBLIC_DATA_SOURCE=live` calls the AutoTrace backend configured by
`NEXT_PUBLIC_AUTOTRACE_API_BASE_URL`. Use `mock` to serve everything from
`src/mocks`, shaped exactly to the Zod contract in `src/domain`.

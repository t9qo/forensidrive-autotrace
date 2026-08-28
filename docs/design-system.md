# ForensiDrive — Design System

> منصة التحقيق الجنائي للمركبات وكشف احتيال التأمين
> Enterprise vehicle-incident forensic investigation & insurance-fraud detection platform.

This document is the source of truth for the visual language. Tokens defined
here are implemented verbatim in `src/app/globals.css` (`@theme` + `:root` /
`.dark`). If a value changes, it changes there and here together.

---

## 1. UI audit of the existing repository

The working directory was **empty** at the start of Phase 1 — no prior
front-end, no framework, no components, no documentation. There is no legacy
architecture to preserve, so this is a greenfield build. Consequently the
"audit" is a set of decisions rather than findings:

| Area | Decision | Rationale |
|---|---|---|
| Framework | Next.js 15 (App Router) + React 19 + TypeScript | Matches the TailAdmin reference; RSC-friendly data boundaries; file-based routing suits a large multi-area app. |
| Styling | Tailwind CSS v4 (`@theme`) + CSS custom properties | Logical-property utilities (`ms-*`, `pe-*`, `border-s`) make RTL/LTR a single build; tokens are real CSS vars usable by Recharts. |
| Component base | Hand-authored shadcn/ui-style primitives on Radix | Own the code, no runtime UI dependency, full control of density and RTL. |
| Data / async | TanStack Query v5 | Caching, background refetch, request-state normalisation for a data-heavy SOC UI. |
| Client state | Zustand (persisted) | Case context + UI preferences only. Everything else is server state via Query. |
| Validation | Zod | One schema = wire contract + TS type + runtime guard against backend drift. |
| Charts | Recharts | Themeable via CSS vars, tree-shakeable, no canvas. |
| Icons | lucide-react | Neutral, consistent stroke; no oversized decorative usage. |

### Reference systems studied (patterns extracted, visual identity **not** copied)

| System | What we took |
|---|---|
| **TailAdmin (Next.js)** | Collapsible icon rail, grouped nav with section labels, sticky header with breadcrumb + utilities, `max-w` centred content well, KPI card anatomy (label · figure · signed delta). |
| **shadcn/ui dashboard-01 / sidebar** | `SidebarProvider` / `Sidebar` / `SidebarInset` composition, `SidebarTrigger` in a sticky header, section cards, TanStack-table data grids, component-composition discipline. |
| **DFIR-IRIS** | Case-centric IA; a persistent **case context** the whole workspace scopes to; the case tab set (Overview / Evidence / Timeline / Notes / IOCs→Entities / Tasks / Audit). |
| **Timesketch** | Forensic timeline UX: structured per-event fields, expandable events, a **side inspector**, category/source facet filters, flag / tag / comment annotations, saved searches. |
| **Wazuh** | Rule-level → severity bucket mapping, high information density in event tables, severity carried by a leading dot + numeric level, raw-event inspector, MITRE ATT&CK references, severity-first sort. |

### Anti-patterns explicitly rejected

No neon/cyber palette · no multi-stop gradients · no glassmorphism · no
oversized decorative icons · no colour without semantic meaning · no unexplained
"AI score" · no simulated result that looks like a real finding.

---

## 2. Design tokens

All colour is **OKLCH** for perceptually even ramps and predictable dark-mode
inversion. Tokens are exposed both as CSS variables (`var(--color-danger)`) and
as Tailwind utilities (`bg-danger`, `text-danger-subtle-foreground`, …).

### 2.1 Neutral system (primary surfaces)

Surfaces are near-neutral with a faint cool cast. Enterprise, low-fatigue,
never pure black in dark mode (SOC / low-light rooms).

| Token | Light | Dark | Use |
|---|---|---|---|
| `--background` | `oklch(0.985 0.002 250)` | `oklch(0.17 0.015 260)` | App canvas |
| `--foreground` | `oklch(0.21 0.02 260)` | `oklch(0.92 0.01 250)` | Primary text |
| `--surface` | `oklch(1 0 0)` | `oklch(0.205 0.017 260)` | Cards, inputs |
| `--surface-sunken` | `oklch(0.97 0.003 255)` | `oklch(0.16 0.014 260)` | Wells, code, table stripes |
| `--muted` / `--muted-foreground` | grey‑50 / slate‑500 | slate‑800 / slate‑400 | Chips, secondary text |
| `--border` / `--border-strong` | slate‑200 / slate‑300 | slate‑700 / slate‑600 | Hairlines / input borders |
| `--ring` | `oklch(0.62 0.13 245)` | `oklch(0.6 0.12 245)` | Focus ring |

### 2.2 Interaction / selection — the "subtle blue"

`--primary` = `oklch(0.55 0.13 250)` (light) / `oklch(0.66 0.13 250)` (dark).
Used for: focus, active nav item, links, selected rows, primary buttons. It is
**restrained** — a working blue, not a brand statement.

### 2.3 Semantic status colours

Only three status hues plus the interaction blue. Every hue ships as a quintet:
`--<tone>` (solid), `--<tone>-foreground` (text on solid),
`--<tone>-subtle` (badge/row background), `--<tone>-subtle-foreground`,
`--<tone>-border`.

| Tone | Hue | Meaning |
|---|---|---|
| `success` | green `oklch(0.58 0.12 155)` | normal · verified · closed · approved · paid |
| `warning` | orange `oklch(0.72 0.15 65)` | review · pending · medium risk · unverified |
| `danger` | red `oklch(0.58 0.19 25)` | high risk · rejected · escalated |
| `critical` | deep red `oklch(0.5 0.2 22)` | severe attack · confirmed fraud · **integrity failure** |
| `info` | = primary blue | active · in-progress · new · linked · selection |

`critical` is a distinct, darker red from `danger` so a `rule.level 15` alert or
a failed hash reads as categorically worse than "high".

### 2.4 Chart series

`--chart-1..6` = blue, green, orange, red, violet, cyan — in that order, so the
first two series are always the most legible and colour-blind-safe. Charts never
introduce a hue outside this set.

### 2.5 Typography

| Property | Value |
|---|---|
| Sans (UI + Arabic) | `"IBM Plex Sans Arabic", "Noto Sans Arabic", "Segoe UI", system-ui, …` |
| Mono (technical values) | `"IBM Plex Mono", "JetBrains Mono", ui-monospace, …` |
| Base size | **15px** (`--text-base`) — tuned up for Arabic legibility |
| Body line-height | 1.6 UI · 1.9 for Arabic prose blocks (`.prose-ar`) |
| Numerals | `font-variant-numeric: tabular-nums` on every figure, table, KPI |

Fonts are referenced by name with a full fallback stack. **Production must
self-host** IBM Plex Sans Arabic + a mono face via `next/font/local` (no external
font CDN from a security tool) — see `docs/frontend-architecture.md`.

Scale (`rem`, 16px root): `2xs 11 · xs 12 · sm 13 · base 15 · lg 17 · xl 20 ·
2xl 24 · 3xl 30`. `sm 13px` is the table/body workhorse for density; `3xl` is
reserved for KPI figures.

Weights: 400 body · 500 emphasis / labels · 600 headings & figures. No 700+ in UI.

### 2.6 Spacing system

Base unit `0.25rem` (Tailwind default). Rhythm is a **4 / 8 / 12 / 16 / 24**
progression; prefer `8` and `12` for intra-component, `16`–`24` between
components, `20`–`32` for page gutters.

Named layout tokens: `--spacing-shell-header: 3.5rem` · `--spacing-sidebar:
16rem` · `--spacing-sidebar-icon: 3.25rem`.

Density: `data-density="compact"` on `<html>` (from the UI store) tightens table
row padding and control heights for analysts who want more rows per screen.

### 2.7 Radius system

`--radius: 0.5rem` base. Derived: `xs 4 · sm 6 · md 8 · lg 10 · xl 14`.
Cards use `--radius-card (0.625rem)`. Badges use `sm`. Pills/avatars `full`.
Nothing is fully rounded except avatars and status dots.

### 2.8 Shadow system

Deliberately shallow — elevation comes from borders and surface steps, not
drop shadows.

| Token | Value | Use |
|---|---|---|
| `--shadow-xs` | `0 1px 2px 0 rgb(15 23 42 / .04)` | Cards, inputs at rest |
| `--shadow-sm` | 2-layer, ~5% | Hover raise |
| `--shadow-md` | 2-layer, ~6% | Dropdowns, popovers, tooltips |
| `--shadow-lg` | 2-layer, ~8% | — |
| `--shadow-overlay` | `0 8px 40px -8px rgb(15 23 42 / .24)` | Sheets / dialogs |

### 2.9 Motion

`transition-colors` (150ms) on interactive elements; sidebar width 200ms
ease-linear; sheet slide 200–300ms. No parallax, no attention-seeking motion.
Respects `prefers-reduced-motion` via the animation utilities.

---

## 3. RTL / LTR strategy

The product is **Arabic-first**. `<html dir="rtl" lang="ar">` is the default
(`src/app/layout.tsx`). English is a first-class toggle (`LocaleToggle` → sets
`document.dir` + i18n locale + persisted preference).

### Rules

1. **Layout is direction-agnostic.** Components use CSS *logical* properties
   only — `ms-*`/`me-*`, `ps-*`/`pe-*`, `border-s`/`border-e`,
   `start-*`/`end-*`, `text-start`. No `left`/`right` in component code. The
   same components serve both directions with zero conditionals.
2. **Icons that encode direction** get `rtl:rotate-180` / `rtl:-scale-x-100`
   (chevrons, trend arrows, the sidebar toggle).
3. **Technical values stay LTR — always.** VIN, plate, IP, hash, URL, Wazuh
   rule id, Case/Claim/Evidence/Policy id, coordinates, device id, phone,
   email. These render through **one** component, `<TechnicalValue>`, which
   applies `dir="ltr"`, `unicode-bidi: isolate`, monospace and tabular
   numerals. Never hand-set `dir` on a value elsewhere.
   - `kind` drives labelling, truncation (middle-truncate for hashes/VIN) and
     the copy affordance. Long values keep the full string on the clipboard and
     in a tooltip.
   - Structured "fields" tables (timeline inspector, evidence metadata) pass
     every value through `<TechnicalValue>`.
4. **Numbers use Latin digits** even in Arabic (`ar-SA-u-nu-latn`) — precision
   matters more than script consistency for investigation data. Prose stays in
   Arabic script. Centralised in `src/lib/format.ts`.
5. **Charts** render LTR internally (Recharts); acceptable for time-axis
   technical data. Axis labels/tooltips are localised.
6. **Mirroring check** is part of Definition of Done: every screen is reviewed
   in both `dir` values at mobile / tablet / desktop.

---

## 4. Component inventory

### Presentation primitives — `src/components/primitives/`
`TechnicalValue` · `CopyButton` · `StatCard` · `PageHeader` · `DefinitionList` ·
`EmptyState` · `QueryBoundary` (loading/error/empty for any query) · `DataToolbar`.

### UI primitives — `src/components/ui/` (shadcn-style, Radix-based)
`Button` · `Badge` · `Card` · `Tabs` · `Table` · `Tooltip` · `Separator` ·
`Skeleton` · `Input` · `ScrollArea` · `Collapsible` · `Avatar` ·
`DropdownMenu` · `Sheet` (incl. `side="inspector"`) · `Sidebar` (Provider /
Inset / Header / Content / Footer / Group / Menu / MenuButton / MenuBadge /
Trigger / `useSidebar`).

### Domain components — `src/components/domain/`
| Component | Purpose |
|---|---|
| `SeverityBadge` / `SeverityDot` | Wazuh severity + numeric rule level |
| `StatusBadge` + `CaseStatusBadge` `ClaimStatusBadge` `AlertStatusBadge` `PriorityBadge` `DispositionBadge` `TaskStatusBadge` | All status vocab, one tone source |
| `EvidenceIntegrityBadge` | verified / unverified / **failed** / pending, with icon |
| `RiskScore` | **Explainable** 0–100 score: meter + signed contributing factors (expandable, with references) + model/computed footnote |
| `RiskScoreCompact` | Value + mini band bar, for table cells |
| `EntityLink` | Person / org / vehicle / IBAN / IP / phone… with type icon, risk marker, LTR identifier |
| `WazuhAlertRow` (+ `WAZUH_ALERT_COLUMNS`) | One operational alert row |
| `ActivityEvent` | Feed / case-rail item |
| `InvestigationTimeline` | Forensic timeline: facet filters, flagged toggle, search, expandable events, **side inspector** with structured fields + linked items + comments |
| `ChainOfCustodyTimeline` | Evidentiary ledger; failed integrity check is loud |
| `ClaimSummary` | Claim Workspace header + primary claim info grid |
| `CaseSummary` | Investigation Workspace case header + linked-object stats |
| `EvidenceSummary` | Forensic evidence header (hashes, source, acquisition) |
| `FindingCard` | Investigative finding; simulated findings visibly tagged |
| `AuditLogList` | Immutable trail with field-level diff + source IP |
| `NoteList` | Investigator notes, pinned float to top |
| `SimulationBanner` / `SimulationTag` | Wraps/marks every Scenario Lab output |
| Charts: `RiskBandDonut` · `TrendAreaChart` · `SeverityBar` · `CategoryBar` | Theme-var-driven, palette-locked |

### Shell — `src/components/shell/`
`AppShell` · `AppSidebar` · `SiteHeader` · `Breadcrumbs` · `CaseContextBar` ·
`ThemeToggle` · `LocaleToggle` · `UserMenu` · `RoutePlaceholder`.

A live gallery of every domain component with mock data is at **`/system`**
(internal reference, not a product page).

---

## 5. Semantic colour → status mapping

Single source: `src/lib/constants/status.ts` and `severity.ts`. No component
hard-codes a colour for a status.

**Wazuh rule level → severity bucket** (`severityFromRuleLevel`):

| Level | Bucket | Tone |
|---|---|---|
| 14–15 | `critical` | critical (deep red) |
| 12–13 | `high` | danger (red) |
| 8–11 | `medium` | warning (orange) |
| 4–7 | `low` | success (green) |
| 0–3 | `info` | muted |

**Fraud-risk score → band** (`riskBandFromScore`): `0–34 low · 35–59 medium ·
60–79 high · 80–100 critical`.

---

## 6. Simulation treatment

Scenario Lab output must never be mistaken for an investigation finding:

- `[data-simulation]` surfaces get a hatched warning-tint background + warning
  border (defined in `globals.css`).
- `SimulationBanner` adds a persistent header ("نتيجة محاكاة") + disclaimer.
- `RiskScore` with `simulated: true` shows a `محاكاة` badge and the sim border.
- `FindingCard` with `simulated: true` renders the hatch + `SimulationTag`.
- A promoted scenario becomes a real `Finding` with `simulated: false` and
  recorded provenance (`promotedToFindingId`).

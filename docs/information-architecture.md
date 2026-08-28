# ForensiDrive — Information Architecture

How the product is organised, how the user moves through it, and the intended
layout of every major screen. Pairs with `design-system.md` (visual language)
and `frontend-architecture.md` (code).

---

## 1. Mental model

ForensiDrive serves an **insurance-fraud investigation team that operates like a
SOC**. Work flows:

```
Telemetry / Claim intake  ──►  Risk scoring  ──►  Triage (Dashboard, Claims)
        │                                              │
        ▼                                              ▼
   Wazuh alerts  ───────────────────────────►  Investigation (Case)
        │                                              │
        ▼                                              ▼
   Digital evidence  ◄──────────────────────►  Findings  ──►  Report
```

Two objects anchor everything:

- **Claim** — the commercial artefact under suspicion (Claim Workspace).
- **Investigation / Case** — the forensic process examining one or more claims,
  vehicles, alerts and evidence items (Investigation Workspace, a real CMS).

A **Case Context** (DFIR-IRIS pattern) can be "entered": once active it is shown
in a persistent bar and downstream screens (Evidence, Alerts, Scenario Lab)
default their filters to it. It is a convenience scope, **not** an access
boundary.

---

## 2. Navigation architecture

Primary nav (`src/lib/constants/navigation.ts`), grouped by how the team works —
caseload first, intelligence sources second, tooling third, admin last:

| # | Route | العربية | Group | Live badge |
|---|---|---|---|---|
| 1 | `/dashboard` | لوحة التحكم | العمليات | — |
| 2 | `/claims` | مطالبات التأمين | العمليات | claims awaiting review |
| 3 | `/investigations` | التحقيقات | العمليات | open investigations |
| 4 | `/vehicles` | المركبات | مصادر المعلومات | — |
| 5 | `/accidents` | الحوادث | مصادر المعلومات | — |
| 6 | `/alerts` | تنبيهات Wazuh | مصادر المعلومات | critical alerts |
| 7 | `/evidence` | الأدلة الرقمية | مصادر المعلومات | — |
| 8 | `/scenario-lab` | مختبر السيناريوهات | الأدوات | — |
| 9 | `/reports` | التقارير | الأدوات | — |
| 10 | `/users` | المستخدمون والصلاحيات | الإدارة | — |
| 11 | `/settings` | الإعدادات | الإدارة | — |

Internal: `/system` — live component gallery (not in nav, not a product page).

**Shell**: right-anchored (RTL) collapsible rail → icon-only → mobile drawer.
Sticky header: sidebar toggle · breadcrumb · global search · locale toggle ·
theme toggle · notifications · user menu. Optional case-context bar below the
header.

**Deep-link routes**
`/claims/[claimId]` · `/investigations/[caseId]` · `/evidence/[evidenceId]`
(+ future `/vehicles/[id]`, `/accidents/[id]`, `/alerts/[id]`, `/entities/[id]`).

---

## 3. Wireframe architecture — every major page

Notation: `[ ]` = card/panel, `│` = column split, `▸` = tab.

### 3.1 Dashboard — communicate operational state in ~5 seconds

```
PageHeader "لوحة التحكم"                                   [period: 7d ▾]
────────────────────────────────────────────────────────────────────────
[ KPI المركبات المراقَبة ] [ KPI المطالبات النشطة ] [ KPI التحقيقات المفتوحة ] [ KPI التنبيهات الحرِجة ]
────────────────────────────────────────────────────────────────────────
[ نظرة عامة على مخاطر الاحتيال            │  [ آخر تنبيهات Wazuh              ]
  Donut توزيع النطاقات + Area للمتوسط     │    6 صفوف WazuhAlertRow
  «٨ بانتظار المراجعة»                    │    → عرض الكل ]
────────────────────────────────────────────────────────────────────────
[ المطالبات عالية المخاطر                 │  [ توزيع أنواع الاحتيال
  جدول: معرّف · حامل الوثيقة · المركبة ·   │    CategoryBar ]
  المبلغ · RiskScoreCompact · الحالة ]     │
                                          │  [ النشاط الأخير
                                          │    ActivityEvent ×6 ]
```
Rule: **four** KPIs, not more. Everything above the fold answers "what needs
attention now?".

### 3.2 Claims list

```
PageHeader "مطالبات التأمين"                               [تصدير]
DataToolbar: بحث · الحالة ▾ · نطاق المخاطر ▾ · شركة التأمين ▾ · [مسح]   (٪ N نتيجة)
────────────────────────────────────────────────────────────────────────
Table (sortable, default: تاريخ الحادث ↓)
  معرّف المطالبة | حامل الوثيقة | المركبة | تاريخ الحادث | المبلغ |
  RiskScoreCompact | ClaimStatusBadge | المحقق | SLA
Pagination
```

### 3.3 Claim Workspace — `/claims/[claimId]` (one of the two most important)

```
[ ClaimSummary ]
  ┌ Header:  ClaimID(LTR) · ClaimStatusBadge · RiskScoreCompact
  │          المحقق · تاريخ التقديم · → القضية المرتبطة
  │          مبلغ المطالبة (كبير)
  └ Primary info (DefinitionList ×3 cols):
     المركبة · VIN · اللوحة · حامل الوثيقة · رقم الوثيقة ·
     شركة التأمين · تاريخ الحادث · الموقع · الورشة (+ network flag)
────────────────────────────────────────────────────────────────────────
Tabs:  ▸ نظرة عامة  ▸ الجدول الزمني  ▸ الأدلة  ▸ تنبيهات Wazuh
       ▸ العناصر    ▸ الملاحظات      ▸ سجل التدقيق

▸ نظرة عامة (default)
   [ RiskScore — EXPLAINABLE ]        │  [ ملخص الحادث ]
     87 / 100  ·  مخاطر حرِجة          │    الرواية · الطرف الثالث · بلاغ الشرطة
     +30 مطالبات متعددة خلال ٤٥ يوم    │  [ إشارات المركبة حول الحادث ]
     +18 شذوذ بيانات التتبّع           │    telematics mini-chart
     +15 تنبيه Wazuh حرِج              │  [ روابط سريعة ]
     +14 عدم تطابق بيانات الدليل        │    القضية · المركبة · حامل الوثيقة
     +10 شبكة إصلاح مشبوهة             │
     (كل عامل قابل للتوسيع + مراجع)     │
     footnote: model · computed at     │

▸ الجدول الزمني  → InvestigationTimeline (facets + side inspector)
▸ الأدلة        → EvidenceSummary list + EvidenceIntegrityBadge
▸ تنبيهات Wazuh  → WazuhAlertRow table (hideCaseColumn)
▸ العناصر       → EntityLink grid + relationship list
▸ الملاحظات      → NoteList
▸ سجل التدقيق     → AuditLogList
```
The risk score is **never** shown as a bare number — factors are always present.

### 3.4 Investigations list

```
PageHeader "التحقيقات"                                     [قضية جديدة]
DataToolbar: بحث · الحالة ▾ · الأولوية ▾
Table (default: آخر تحديث ↓)
  معرّف القضية | العنوان | CaseStatusBadge | PriorityBadge |
  المطالبة المرتبطة | #استنتاجات | #مهام مفتوحة | المحقق | آخر تحديث
```

### 3.5 Investigation Workspace — `/investigations/[caseId]` (behaves like a CMS)

```
[ CaseSummary ]
  CaseID(LTR) · CaseStatusBadge · PriorityBadge · [DispositionBadge]
  العنوان · التصنيف
  المحقق الرئيسي · المحللون · فُتحت/أُغلقت
  ملخص القضية (prose)
  ── linked stats: المطالبة · المركبة · #الأدلة · #التنبيهات · #الاستنتاجات
────────────────────────────────────────────────────────────────────────
Action bar:  [إضافة دليل] [إضافة استنتاج] [ربط تنبيه] [إسناد محلل] [تصعيد] [إنشاء تقرير]
────────────────────────────────────────────────────────────────────────
Tabs:  ▸ نظرة عامة  ▸ الاستنتاجات  ▸ الأدلة  ▸ التنبيهات  ▸ العناصر
       ▸ الجدول الزمني  ▸ المهام  ▸ الملاحظات  ▸ سجل التدقيق

▸ نظرة عامة   : linked claim risk score · latest findings · open tasks · activity rail
▸ الاستنتاجات  : FindingCard list (simulated ones hatched + tagged)
▸ الأدلة      : EvidenceSummary list; row → ChainOfCustodyTimeline
▸ التنبيهات    : WazuhAlertRow table + [ربط تنبيه]
▸ العناصر     : EntityLink graph + relationship list
▸ الجدول الزمني : InvestigationTimeline — expandable events + side inspector
                 (fields, linked evidence/alerts/entities, flag, tags, comments)
▸ المهام      : task list, TaskStatusBadge, assignee, due
▸ الملاحظات    : NoteList (pinned float up)
▸ سجل التدقيق   : AuditLogList (immutable, field-level diff, source IP)
```

### 3.6 Vehicles

```
DataToolbar: بحث (VIN/لوحة/مالك) · حالة المراقبة ▾
Table: VIN(LTR) | اللوحة | الطراز/السنة | المالك | حالة المراقبة |
       risk flags | #مطالبات مفتوحة | آخر إشارة تتبّع
Detail: بيانات المركبة · مسار التتبّع (chart) · المطالبات/الحوادث المرتبطة
```

### 3.7 Accidents

```
DataToolbar: بحث · النوع ▾ · الحالة ▾ · الخطورة ▾
Table: المرجع | المركبة | النوع | SeverityBadge | وقت الوقوع | الموقع |
       طرف ثالث | مطابقة التتبّع ✓/✗ | المطالبة
Detail: الرواية · نافذة التتبّع حول الحادث · الأدلة الميدانية
```

### 3.8 Wazuh Alerts — operational, not decorative

```
[ SeverityBar ملخّص ]  حرِج 3 · مرتفع 3 · متوسط 2 · منخفض 3 · معلوماتي 1
DataToolbar: بحث (قاعدة/وصف/أصل) · الخطورة ▾ · الحالة ▾ · الوكيل ▾
────────────────────────────────────────────────────────────────────────
Table (dense, default: التوقيت ↓ then severity):
  ● SeverityBadge (+level) | وصف القاعدة + RuleID(LTR) | الوكيل/الأصل |
  التوقيت (relative) | AlertStatusBadge | → القضية
Row click → side inspector: raw event JSON · rule groups · MITRE ATT&CK ·
            decoder/location · [ربط بقضية] [إغلاق] [إنذار خاطئ]
```

### 3.9 Digital Evidence — forensic semantics

```
DataToolbar: بحث (معرّف/ملف/SHA-256) · المصدر ▾ · حالة السلامة ▾
Table:
  معرّف الدليل(LTR) | القضية | اسم الملف | SHA-256 (truncated + copy) |
  MIME | الحجم | المصدر | استحوذ عليه | وقت الاستحواذ | EvidenceIntegrityBadge
────────────────────────────────────────────────────────────────────────
Detail — `/evidence/[evidenceId]`:
  [ EvidenceSummary ]  معرّف · القضية · اسم الملف · SHA-256 · MD5 · MIME ·
                       الحجم · المصدر · المُستحوِذ · وقت الاستحواذ ·
                       موقع التخزين · IntegrityBadge · مختوم؟
  [ ChainOfCustodyTimeline ]  كل نقطة تحقق: الفعل · الفاعل · من→إلى ·
                              بصمة نقطة التحقق · ملاحظة
                              (فشل التحقق = صف أحمر بارز)
  ▸ معاينة  ▸ البيانات الوصفية الخام  ▸ الاستنتاجات المرتبطة
```

### 3.10 Scenario Lab — simulation, unmistakably

```
PageHeader "مختبر السيناريوهات"
┌─ لوحة المدخلات (يمين) ────────┐   ┌─ SimulationBanner (يسار) ───────────┐
│ مبلغ المطالبة        [____]    │   │ ⚠ نتيجة محاكاة — ليست استنتاجاً       │
│ سرعة المركبة (كم/س)  [==●===]  │   │ [ RiskScore  simulated:true ]        │
│ اتساق GPS            (تبديل)   │   │   72 / 100 · مخاطر مرتفعة            │
│ اشتباه انتحال GPS    (تبديل)   │   │   +factors…                          │
│ خطورة التنبيه        [حرِج ▾]  │   │ التوصية: طلب مستندات إضافية           │
│ مطالبات سابقة / نافذة [_]/[_]  │   │ السرد: …                             │
│ سلامة الأدلة         [فشل ▾]   │   │ الفرق عن الأساس: +14                  │
│ شذوذ التتبّع          (تبديل)   │   │ [حفظ السيناريو] [ترقية إلى استنتاج]  │
│ شبكة إصلاح مشبوهة    (تبديل)   │   └─────────────────────────────────────┘
│ مدة العلاقة (شهور)   [__]      │
└──────────────────────────────┘
Saved scenarios list below.
```
Hatched background + warning border on the whole output column. Promotion
records provenance.

### 3.11 Reports

```
DataToolbar: بحث · النوع ▾ · حالة الاعتماد ▾
Table: العنوان | القضية | النوع | المُنشئ | تاريخ الإنشاء | حالة الاعتماد
Preview: ترويسة القضية + الاستنتاجات + الأدلة الداعمة + سجل التدقيق  → [تصدير PDF]
```

### 3.12 Users & Roles

```
DataToolbar: بحث · الدور ▾ · الفريق ▾
Table: Avatar+الاسم | البريد(LTR) | الدور | الفريق | آخر نشاط | الحالة
[ مصفوفة الصلاحيات ]  role × capability grid
```

### 3.13 Settings

```
[ الحساب ]        الاسم · البريد · تغيير كلمة المرور
[ العرض ]         السمة (ThemeToggle) · الكثافة (comfortable/compact) · اللغة
[ التنبيهات ]      قنوات · حدود الخطورة
[ تكامل Wazuh ]    عنوان الـ API · الفهرس · اختبار الاتصال
[ مصدر البيانات ]   mock / live  (dev only)
```

---

## 4. Entity relationships (domain model)

```
Vehicle ──1:N── Accident ──0:1── Claim ──0:1── Investigation(Case)
   │                                  │              │
   └── TelematicsSample               │              ├── Finding (N)
                                      │              ├── CaseTask (N)
Claim ──1:1── RiskScore ──1:N── RiskFactor          ├── Note (N)
   │                                                 ├── AuditLogEntry (N)
   └── policyholder / repairShop (Entity refs)       └── TimelineEvent (N)

Investigation ──N:M── Evidence ──1:N── ChainOfCustodyEntry
Investigation ──N:M── WazuhAlert  (WazuhAlert.ruleLevel → Severity bucket)
Investigation ──N:M── Entity ──N:M── Entity   (EntityRelationship)

Scenario ── inputs(ScenarioInputs) → result(ScenarioResult, simulated:true)
         └── promotedToFindingId? → Finding(simulated:false)
```

Full field-level schemas: `src/domain/schemas/*` (Zod, single source of truth).

---

## 5. Cross-cutting UX rules

| Rule | Where enforced |
|---|---|
| Technical values LTR + copyable | `<TechnicalValue>` — the only mechanism |
| One loading / error / empty treatment | `<QueryBoundary>` |
| One search + filter + count header | `<DataToolbar>` |
| Status colour never hard-coded | `src/lib/constants/status.ts` + badge components |
| Severity from rule level in one place | `severityFromRuleLevel()` |
| Simulated ≠ real | `[data-simulation]` + `SimulationBanner` + tagged `Finding` |
| Dates: UTC on wire, operator tz on screen, Latin digits | `src/lib/format.ts` |
| Every screen validated in RTL **and** LTR at 3 breakpoints | Definition of Done |

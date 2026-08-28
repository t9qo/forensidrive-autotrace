# Domain model and invariants

## Aggregate boundaries

| Aggregate | Owns | Important invariants |
|---|---|---|
| Identity | User, Role, Permission | inactive users cannot act; role changes are audited |
| Claim | policy/vehicle/accident/insured links, assignment | one active linked investigation by default; money has currency |
| Investigation | members, status, findings, notes, entity links | only valid transitions; owner is an active member |
| Evidence | metadata, versions, custody events | blob immutable per version; SHA-256 required; custody append-only |
| RiskAssessment | factors and immutable result | score is deterministic, versioned and explainable |
| WazuhAlert | normalized alert and correlation links | source identity is idempotent; raw metadata is bounded/redacted |
| InvestigationEvent | source-neutral timeline event | immutable; source reference supports deduplication |
| Scenario | scenario runs and promotion provenance | always SIMULATION until an explicit promotion command |
| Audit | security/audit records | append-only; no secrets; before/after is allow-listed |

## Relationships

```text
Vehicle --< VehicleParty >-- Party --< InsurancePolicy >-- Vehicle
   |                                      |
   +--< Accident --< InsuranceClaim >-----+
                         |
                         +-- RiskAssessment --< RiskFactor
                         +-- Investigation --< InvestigationMember >-- User
                                  |--< Finding
                                  |--< Note
                                  |--< Evidence --< EvidenceVersion
                                  |                 --< ChainOfCustodyEvent
                                  |--< AlertLink >-- WazuhAlert
                                  |--< EntityRelationship >-- Entity
                                  +--< InvestigationEvent
```

`ActivityEvent` is an operator-facing projection. `AuditLog` is a security
record; neither substitutes for the other. `Report` records the immutable input
snapshot and output object reference. Display identifiers are allocated by a
transactional yearly sequence and are never accepted as proof of access.

## Command-oriented API

Generic updates are intentionally limited. Workflow operations are explicit:

- `POST /claims/{id}/risk-assessments`
- `POST /claims/{id}/investigation`
- `POST /investigations/{id}/transitions`
- `POST /investigations/{id}/members`
- `POST /investigations/{id}/evidence/upload-intents`
- `POST /evidence/{id}/finalize` and `/verify`
- `POST /investigations/{id}/alerts/{alertId}/link`
- `POST /scenarios/{id}/runs` and `/runs/{runId}/promote`

Queries return purpose-built aggregates such as `ClaimDetail`,
`InvestigationDetail` and `DashboardSummary`; they do not expose persistence
rows. The normative wire contract is `openapi/openapi.yaml`.


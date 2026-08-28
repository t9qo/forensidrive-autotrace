# ForensiDrive backend architecture

Status: architecture baseline for the first vertical slice (2026-08-27).

## Purpose and boundaries

ForensiDrive is an investigation system, not a collection of independent CRUD
screens. The primary consistency boundary is an `Investigation`; a `Claim` is
the intake and insurance context, while evidence, alerts, findings, entities and
the unified timeline are investigative material linked to that case.

The first vertical slice is:

```text
Claim -> deterministic Risk Assessment -> Investigation
      -> Evidence + append-only custody
      -> normalized Wazuh Alert
      -> unified Timeline -> aggregate Dashboard
```

The frontend remains a separate consumer of `/api/v1`. Internal UUIDs are used
for joins and authorization. Display references (`CASE-2026-000124`,
`CLM-2026-00871`, `EVD-2026-00429`) are unique lookup aids only.

## Architecture

The backend is a modular monolith initially. This keeps transactions and audit
guarantees straightforward while leaving explicit ports for storage and Wazuh.

```text
HTTP/OpenAPI adapters
  -> authentication + request context + validation
  -> authorization policy (action + resource scope)
  -> application commands/queries
  -> domain rules (state machine, risk, custody, correlation)
  -> repository/object-storage/Wazuh ports
  -> PostgreSQL, S3-compatible storage, Wazuh adapters
```

Modules: Identity & Access, Claims, Investigations, Evidence, Risk, Wazuh,
Timeline, Scenario Lab, Reporting, and Audit. Modules communicate through
application interfaces and durable outbox events rather than reading each
other's tables opportunistically.

## Key decisions

- PostgreSQL is the system of record. JSONB is reserved for bounded source
  metadata, event metadata and audit diffs; business fields stay typed.
- Evidence blobs live behind `EvidenceObjectStore`; metadata, hashes, versions
  and custody remain in PostgreSQL. API responses never reveal object keys.
- Upload is staged: create upload intent, stream while hashing, finalize only
  after size/hash verification, then append `UPLOADED` and `HASHED` custody
  events in one database transaction.
- Timeline entries are immutable projections. Each source command appends an
  `investigation_event`; retrieval sorts by event time and UUID tie-breaker.
- Audit and custody tables reject UPDATE/DELETE at the database layer. Corrections
  are new events referring to the superseded record.
- Mutating requests accept `Idempotency-Key`; responses carry `X-Request-ID`.
  Optimistic concurrency uses an integer `version`/`If-Match` on case commands.
- Scenario runs are physically and logically marked `SIMULATION`. Promotion is
  an explicit authorized command that creates a real finding with provenance;
  runs never affect operational metrics directly.

## Investigation lifecycle

```text
NEW -> TRIAGE -> UNDER_INVESTIGATION -> WAITING_REVIEW -> CLOSED
          |              |                    |
          +----------> ESCALATED <------------+
                         |       \
                         +-------> UNDER_INVESTIGATION
```

Allowed transitions are enforced in `investigation-state-machine.ts`:

| From | Allowed to |
|---|---|
| NEW | TRIAGE, CLOSED |
| TRIAGE | UNDER_INVESTIGATION, ESCALATED, CLOSED |
| UNDER_INVESTIGATION | WAITING_REVIEW, ESCALATED |
| WAITING_REVIEW | UNDER_INVESTIGATION, ESCALATED, CLOSED |
| ESCALATED | UNDER_INVESTIGATION, WAITING_REVIEW, CLOSED |
| CLOSED | none |

Closing requires a disposition and `investigation.close`; reopening is a
separate future command with stricter policy, not a generic status patch.

## Authentication and request security

Production authentication uses OIDC Authorization Code + PKCE for operators.
The API validates issuer, audience, signature, expiry and nonce and maps the
subject to an active local user. Short-lived service credentials are used for
Wazuh ingestion. Cookies, if used by a BFF, are Secure, HttpOnly and SameSite;
state-changing cookie requests require CSRF protection.

Every command constructs an `AuthorizationContext` from trusted token claims and
database membership. Tenant/resource filters are applied inside repository
queries to prevent IDOR. Request DTOs are allow-listed; domain entities are
never populated directly from request objects. Default page size is 25 and the
hard maximum is 100. Filter/sort fields are endpoint-specific allow-lists.

Evidence downloads use a short-lived opaque download token after an authorization
check. Object keys, Wazuh credentials, raw authentication headers and secrets are
never serialized or audited. Login, exports, downloads, risk overrides, role
changes and case closure have additional rate limits.

## Reliability and operations

An outbox row is committed with business changes. Workers publish timeline/audit
projections and integration work with retry and a dead-letter state. Correlation
IDs flow through HTTP, outbox, Wazuh ingestion and audit. Metrics cover command
latency/errors, authorization denials, hash failures, ingestion lag, duplicate
alerts, outbox age and risk-version distribution.

## Research influences

- DFIR-IRIS informs collaborative case ownership, members, notes and technical
  artifacts, while ForensiDrive uses explicit command endpoints and stronger
  evidence integrity boundaries.
- Timesketch informs a case-scoped view over events from multiple source
  timelines, annotations and deterministic chronological retrieval.
- Wazuh informs JSON alert ingestion, rule/agent/MITRE fields, severity mapping,
  and both Indexer polling and custom JSON integration adapters.

References: [DFIR-IRIS documentation](https://docs.dfir-iris.org/),
[Timesketch concepts](https://timesketch.org/guides/user/basic-concepts/),
[Timesketch sketch overview](https://timesketch.org/guides/user/sketch-overview/),
[Wazuh external integrations](https://documentation.wazuh.com/current/user-manual/manager/integration-with-external-apis.html),
[Wazuh Indexer alert query](https://documentation.wazuh.com/current/user-manual/indexer-api/use-case.html).


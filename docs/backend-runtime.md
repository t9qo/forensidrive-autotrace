# Phase 2 backend runtime

## Local startup

1. Copy `.env.example` to `.env.local` and replace every backend placeholder.
2. Start PostgreSQL 16 and create a dedicated application database/role.
3. Run `npm run db:migrate`.
4. Set the one-time `BOOTSTRAP_*` variables and run
   `npm run user:bootstrap`; immediately clear the password variable.
5. Run `npm run dev`. The API is served at `/api/v1` by the Next.js Node runtime.

The bearer token returned by `POST /api/v1/auth/login` is opaque. Only its
peppered SHA-256 digest is stored. Logout revokes the active session; disabled
users are rejected and their presented session is revoked. Production should
terminate TLS at a trusted proxy and pass a validated client IP header.

## Runtime modules

- `src/server/db`: PostgreSQL pool, transaction boundary, migration runner and
  parameterized repositories.
- `src/server/security`: salted scrypt passwords, opaque sessions, database
  rate limiting, RBAC and audit redaction.
- `src/server/application/backend-application.ts`: transactional workflows and
  resource-level authorization.
- `src/server/storage`: object-store port and path-isolated local adapter.
- `src/server/integrations`: Wazuh client, fixture client, normalization and
  ingestion coordinator.
- `src/server/http`: strict Zod DTOs and the versioned API dispatcher.

## Operational notes

- Mutating protected endpoints require `Idempotency-Key`. Phase 2 persists the
  supporting idempotency schema; response replay orchestration remains pending.
- Evidence is written under an opaque UUID key with mode `0600`; the metadata
  API never returns that key. A recognized content signature must match the
  declared MIME type.
- The local adapter uses a write-then-rename operation and compensating deletion
  when the database transaction fails. S3-compatible storage implements the
  same `EvidenceObjectStore` contract.
- Wazuh Indexer pull credentials exist only in server environment configuration. Invalid
  payloads produce a safe error code and payload digest, never a full payload.
- Timeline queries union claim, accident, evidence, custody, Wazuh, finding,
  note and investigation-event sources and order by timestamp plus UUID.
- Dashboard risk aggregation explicitly filters `provenance='OPERATIONAL'` so
  Scenario Lab results cannot affect operational metrics.

## Known Phase 2 boundaries

- PostgreSQL migrations could not be executed in the current workspace because
  no PostgreSQL server or running Docker daemon was available. Repository,
  transaction and SQL-boundary tests run without a live server; migration
  execution remains the deployment gate.
- The deprecated Phase 1 two-step evidence upload-intent/finalize contract is
  not implemented by the local adapter. Direct multipart upload is executable.
- S3 storage, automatic Wazuh scheduling/cursor persistence, report rendering,
  entity mutation, and idempotent response replay remain adapter/workflow work;
  they are not replaced by hidden mocks.

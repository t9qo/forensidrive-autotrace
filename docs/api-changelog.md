# API contract changelog

## Phase 2 — 2026-08-27

- Added executable authentication routes: `POST /auth/login`, `GET /auth/me`
  and `POST /auth/logout`.
- Added the requested `POST /claims/{id}/risk` alias while retaining
  `/risk-assessments`.
- Added collection routes for vehicles, accidents, investigations, evidence,
  scenarios, reports and users.
- Added `POST /wazuh/alerts/ingest` for a validated internal/service ingestion
  boundary. Raw Wazuh credentials never cross this boundary.
- Added direct multipart `POST /investigations/{id}/evidence` for the initial
  local object-store adapter. The Phase 1 upload-intent/finalize endpoints remain
  documented as deprecated, but are not implemented by the local adapter. An S3
  adapter can restore the two-step flow without changing evidence metadata.
- All protected operations require an opaque bearer session and return an
  `X-Request-ID` correlation header. No existing response examples were removed.
- Stabilized the reconciled risk contract: factors now use `factorType`
  (replacing the backend-only `type` name) and retain `confidence`, references,
  `provenance`, and `rawTotal`.
- Operational `POST /claims/{id}/risk` no longer accepts caller-authored fraud
  signals. It derives inputs and references from PostgreSQL. Scenario runs keep
  the explicit `RiskInputs` body because they are isolated simulations.
- Added `GET /claims/{id}/risk` for the latest persisted assessment.
- Login accepts optional `tenantId` to disambiguate the same email address across
  multiple tenants; single-tenant email login remains backward compatible.

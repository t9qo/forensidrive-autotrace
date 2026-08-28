# Backend test strategy

The test pyramid prioritizes domain behavior over endpoint snapshots.

- Unit: lifecycle transition table, deterministic risk factors/bands/clamping,
  Wazuh normalization/redaction, filename validation and SHA-256 verification.
- Policy: each RBAC matrix row plus tenant, membership, ownership, restricted
  evidence and inactive-user cases. Include cross-tenant opaque-ID attempts.
- Repository integration (PostgreSQL): constraints, optimistic concurrency,
  idempotency, display-ID allocation, outbox atomicity and append-only triggers.
- Object-store contract: local and S3-compatible adapters run the same suite;
  interrupted upload, size mismatch, hash mismatch and quarantine cases.
- API contract: validate request/response examples and implementation responses
  against `openapi/openapi.yaml`; enforce pagination maximum and safe filters.
- End-to-end slice: claim -> risk -> case -> evidence -> alert link -> unified
  timeline -> dashboard, including audit/custody assertions.
- Security: forged/expired tokens, IDOR, mass-assignment fields, path-like and
  Unicode filenames, MIME spoofing, oversized payloads, SSRF, rate limits and
  audit redaction.

CI gates: formatting/lint, TypeScript, unit/policy tests, migration on a clean
database, integration tests, OpenAPI validation and production build. Hash and
normalizer fixtures must be stable and never depend on live Wazuh.


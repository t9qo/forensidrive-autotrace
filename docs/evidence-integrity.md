# Evidence integrity and chain of custody

Evidence metadata and binary objects are separate. `EvidenceObjectStore` exposes
stage, commit, open-for-verification and issue-download capabilities; domain code
never receives a filesystem path or bucket key.

## Acquisition protocol

1. Authorize `evidence.upload` for the investigation and validate a sanitized
   display filename, declared MIME type and expected size.
2. Create an `Evidence` row and short-lived upload intent in `PENDING` state.
3. Stream bytes to quarantine while computing SHA-256. Enforce byte limit and
   content sniffing; never trust the extension or client hash.
4. Finalize in one transaction: create immutable `EvidenceVersion`, mark the
   object committed, set integrity status, append `UPLOADED` and `HASHED`, add a
   timeline event and audit record.
5. Malware analysis may quarantine access but never alters the original bytes.

Evidence versions are immutable. A derivative/export is a new version or related
evidence object with provenance, not replacement of the original. Verification
recomputes SHA-256 through the storage port and appends `VERIFIED` or
`VERIFICATION_FAILED`. Access, download, transfer and export append custody
events with actor, timestamp, purpose, request ID and optional recipient.

The database migration installs triggers that reject UPDATE/DELETE on
`chain_of_custody_events` and `audit_logs`. Operational access to the database
must not own or bypass those triggers. Retention/legal-hold deletion is a future
privileged workflow that preserves tombstone/audit records.


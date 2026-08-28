# Wazuh integration design

```text
Wazuh Indexer poller | custom JSON integration | future event transport
                         -> WazuhClient port
                         -> normalizer
                         -> idempotent WazuhAlert repository
                         -> correlation/linking service
                         -> claim/investigation timeline + risk inputs
```

The internal alert schema contains source instance/id, observed timestamp,
rule id/level/description/groups, normalized severity, agent, asset reference,
MITRE data, location/decoder, selected raw metadata, ingestion timestamp and
normalizer version. Credentials, headers and arbitrary full source payloads are
not retained. Approved raw fields are size-bounded and redacted.

`(source_instance_id, source_alert_id)` is unique, making polling/webhook retries
idempotent. A cursor per source instance tracks polling progress; late events are
accepted by source timestamp. Normalization failures go to a dead-letter record
with payload digest and safe error details.

Correlation produces suggestions using configured rules (agent/asset mapping,
VIN/device identifiers, time window and known claim/case references). It never
silently links ambiguous alerts. A user/service with `alert.link` confirms the
link, which appends audit and timeline events. Severity mapping is versioned and
covered by fixtures because Wazuh levels may evolve independently of UI buckets.


# Explainable risk scoring v1

The v1 engine is deterministic. An assessment is immutable and stores the input
snapshot digest, rule version, baseline, ordered factors, unclamped total and
final score. Recalculation creates a new assessment; an override records reason,
actor and the original computed score.

```text
raw_total = baseline + sum(active factor weights)
score = min(100, max(0, raw_total))
LOW 0..24 | MEDIUM 25..49 | HIGH 50..74 | CRITICAL 75..100
```

Initial rules:

| Factor | Predicate | Weight |
|---|---|---:|
| MULTIPLE_RECENT_CLAIMS | 2+ prior claims in <= 90 days | +30 |
| VEHICLE_TELEMETRY_ANOMALY | anomaly detected | +18 |
| CRITICAL_WAZUH_ALERT | highest linked alert is critical | +15 |
| EVIDENCE_METADATA_MISMATCH | any evidence integrity failure | +14 |
| SUSPICIOUS_REPAIR_NETWORK | repair network flagged | +10 |

Every factor carries description, source, confidence and supporting references.
The API never returns a score without factors and version. Scenario runs invoke
the same engine with `SIMULATION` provenance and are excluded from dashboard
queries. See `src/server/domain/risk-engine.ts` for the executable specification.


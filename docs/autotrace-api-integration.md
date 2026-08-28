# AutoTrace API integration notes

Frontend live mode now reads the AutoTrace backend through:

```env
NEXT_PUBLIC_DATA_SOURCE=live
NEXT_PUBLIC_AUTOTRACE_API_BASE_URL=http://192.168.164.137:8000
```

The centralized integration remains in `src/api`:

- `src/api/client.ts` owns HTTP transport and normalized errors.
- `src/api/services/index.ts` owns all endpoint paths and response mapping.
- Components continue to call hooks from `src/api/hooks`.

## Integrated endpoints

| Endpoint | Frontend consumer |
|---|---|
| `GET /api/health` | Header backend status indicator |
| `GET /api/dashboard/summary` | Dashboard KPI and summary widgets |
| `GET /api/vehicles` | Vehicles list |
| `GET /api/vehicles/{vin}` | Vehicle detail service |
| `GET /api/claims` | Claims list |
| `GET /api/claims/{claim_id}` | Claim workspace |
| `GET /api/evidence` | Evidence list |
| `GET /api/evidence/{evidence_id}` | Evidence detail workspace |
| `GET /api/audit-logs` | Claim/investigation audit tabs and audit-derived alert summary |

## Verification status

Live endpoint verification is currently blocked by VM/network reachability from the frontend machine:

```text
curl http://192.168.164.137:8000/api/health
curl: (28) Failed to connect to 192.168.164.137:8000 after 21039 ms: Could not connect to server

Test-NetConnection 192.168.164.137 -Port 8000
PingSucceeded: False
TcpTestSucceeded: False
```

Treat this as a VM/network configuration issue before debugging frontend code. Check that port `8000` is reachable, the backend is listening on an interface outside the Ubuntu VM rather than only `127.0.0.1`, routing/network mode allows the frontend machine to reach `192.168.164.137`, and CORS allows the frontend origin.

## Known response mismatches

The endpoint list does not describe exact response schemas, and Swagger was unreachable with the same network issue. The service layer therefore accepts arrays or common paginated envelopes (`items`, `data`, `results`, `rows`) and maps common casing variants only.

Current UI fields that may not be returned by AutoTrace are shown with minimal placeholders in the UI model boundary: policyholder name, insurer, vehicle make/model/year label, plate, investigator name, evidence actor name, Wazuh rule metadata, trend deltas, fraud-risk trend points, and chain-of-custody entries. These are not fabricated as business facts; they are documented display fallbacks until the backend contract includes those fields.

No corresponding AutoTrace endpoint was provided for investigations, accidents, entities, scenarios, reports, users, or mutation workflows. Those service methods retain their prior mock or not-in-live-contract behavior.

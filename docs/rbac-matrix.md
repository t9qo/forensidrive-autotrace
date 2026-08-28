# RBAC and resource authorization

Roles grant candidate permissions; a resource policy must also pass. `ADMIN`
does not bypass evidence classification checks unless explicitly granted.

| Permission | Admin | Investigation manager | Forensic analyst | Fraud analyst | SOC analyst | Viewer |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| claim.read | yes | yes | case scope | yes | linked scope | case scope |
| claim.assign | yes | yes | no | no | no | no |
| investigation.create | yes | yes | no | yes | no | no |
| investigation.read | yes | yes | member | member | member | member |
| investigation.manage_members | yes | yes | owner | no | no | no |
| investigation.transition | yes | yes | owner/member | member | no | no |
| investigation.close | yes | yes | no | no | no | no |
| finding.write | yes | yes | member | member | member | no |
| evidence.read | classified grant | yes | member + classification | member + classification | member + classification | restricted only if granted |
| evidence.upload | yes | yes | member | no | member | no |
| evidence.download | explicit | yes | member + classification | member + classification | member + classification | no |
| evidence.export | explicit | yes | explicit | no | no | no |
| alert.ingest | service only | no | no | no | service/SOC | no |
| alert.link | yes | yes | member | member | member | no |
| risk.generate | yes | yes | member | yes | no | no |
| risk.override | yes | yes | no | explicit | no | no |
| scenario.run | yes | yes | member | yes | yes | no |
| scenario.promote | yes | yes | owner | member | no | no |
| report.generate | yes | yes | owner | member | no | no |
| user.manage / role.manage | yes | no | no | no | no | no |
| audit.read | yes | manager scope | case scope | case scope | case scope | no |

Resource policy checks active user, tenant, investigation membership/ownership,
claim assignment, evidence classification, purpose, and any legal hold. Denials
use 404 where revealing resource existence would leak information; otherwise
403. All sensitive reads and every mutation are audited.


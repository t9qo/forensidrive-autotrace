-- Phase 2 runtime additions. This migration is intentionally forward-only.
ALTER TABLE users ADD COLUMN password_hash text;
ALTER TABLE users ADD COLUMN password_changed_at timestamptz;

CREATE TABLE auth_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash char(64) NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_ip inet,
  user_agent text,
  CHECK (expires_at > created_at)
);
CREATE INDEX auth_sessions_active_token ON auth_sessions(token_hash, expires_at)
  WHERE revoked_at IS NULL;

CREATE TABLE evidence_access_grants (
  evidence_id uuid NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  granted_by uuid NOT NULL REFERENCES users(id),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (evidence_id, user_id)
);

-- Store only a digest for malformed external events; never retain credentials or
-- an unrestricted Wazuh payload in an error table.
CREATE TABLE wazuh_ingestion_failures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  source_instance_id text NOT NULL,
  payload_sha256 char(64) NOT NULL,
  safe_error_code text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE idempotency_records (
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  actor_id uuid NOT NULL REFERENCES users(id),
  idempotency_key text NOT NULL,
  request_digest char(64) NOT NULL,
  response_status integer NOT NULL,
  response_body jsonb,
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (tenant_id, actor_id, idempotency_key)
);

CREATE TABLE rate_limit_buckets (
  bucket_key char(64) PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  attempts integer NOT NULL CHECK (attempts > 0),
  expires_at timestamptz NOT NULL
);

INSERT INTO roles(code) VALUES
  ('ADMIN'), ('INVESTIGATION_MANAGER'), ('FORENSIC_ANALYST'),
  ('FRAUD_ANALYST'), ('SOC_ANALYST'), ('VIEWER')
ON CONFLICT (code) DO NOTHING;

INSERT INTO permissions(code) VALUES
  ('claim.read'), ('claim.assign'), ('investigation.create'),
  ('investigation.read'), ('investigation.manage_members'),
  ('investigation.transition'), ('investigation.close'), ('finding.write'),
  ('evidence.read'), ('evidence.upload'), ('evidence.download'),
  ('evidence.export'), ('alert.ingest'), ('alert.link'), ('risk.generate'),
  ('risk.override'), ('scenario.run'), ('scenario.promote'),
  ('report.generate'), ('user.manage'), ('role.manage'), ('audit.read')
ON CONFLICT (code) DO NOTHING;

-- Seed the documented role grants from permission codes. Resource-level policy
-- is still enforced by application services.
WITH grants(role_code, permission_code) AS (VALUES
  ('ADMIN','claim.read'), ('ADMIN','claim.assign'), ('ADMIN','investigation.create'),
  ('ADMIN','investigation.read'), ('ADMIN','investigation.manage_members'), ('ADMIN','investigation.transition'),
  ('ADMIN','investigation.close'), ('ADMIN','finding.write'), ('ADMIN','evidence.read'),
  ('ADMIN','evidence.upload'), ('ADMIN','evidence.download'), ('ADMIN','evidence.export'),
  ('ADMIN','alert.link'), ('ADMIN','risk.generate'), ('ADMIN','risk.override'),
  ('ADMIN','scenario.run'), ('ADMIN','scenario.promote'), ('ADMIN','report.generate'),
  ('ADMIN','user.manage'), ('ADMIN','role.manage'), ('ADMIN','audit.read'),
  ('INVESTIGATION_MANAGER','claim.read'), ('INVESTIGATION_MANAGER','claim.assign'),
  ('INVESTIGATION_MANAGER','investigation.create'), ('INVESTIGATION_MANAGER','investigation.read'),
  ('INVESTIGATION_MANAGER','investigation.manage_members'), ('INVESTIGATION_MANAGER','investigation.transition'),
  ('INVESTIGATION_MANAGER','investigation.close'), ('INVESTIGATION_MANAGER','finding.write'),
  ('INVESTIGATION_MANAGER','evidence.read'), ('INVESTIGATION_MANAGER','evidence.upload'),
  ('INVESTIGATION_MANAGER','evidence.download'), ('INVESTIGATION_MANAGER','evidence.export'),
  ('INVESTIGATION_MANAGER','alert.link'), ('INVESTIGATION_MANAGER','risk.generate'),
  ('INVESTIGATION_MANAGER','risk.override'), ('INVESTIGATION_MANAGER','scenario.run'),
  ('INVESTIGATION_MANAGER','scenario.promote'), ('INVESTIGATION_MANAGER','report.generate'),
  ('INVESTIGATION_MANAGER','audit.read'),
  ('FORENSIC_ANALYST','claim.read'), ('FORENSIC_ANALYST','investigation.read'),
  ('FORENSIC_ANALYST','investigation.manage_members'), ('FORENSIC_ANALYST','investigation.transition'),
  ('FORENSIC_ANALYST','finding.write'), ('FORENSIC_ANALYST','evidence.read'),
  ('FORENSIC_ANALYST','evidence.upload'), ('FORENSIC_ANALYST','evidence.download'),
  ('FORENSIC_ANALYST','alert.link'), ('FORENSIC_ANALYST','risk.generate'),
  ('FORENSIC_ANALYST','scenario.run'), ('FORENSIC_ANALYST','scenario.promote'),
  ('FORENSIC_ANALYST','report.generate'), ('FORENSIC_ANALYST','audit.read'),
  ('FRAUD_ANALYST','claim.read'), ('FRAUD_ANALYST','investigation.create'),
  ('FRAUD_ANALYST','investigation.read'), ('FRAUD_ANALYST','investigation.transition'),
  ('FRAUD_ANALYST','finding.write'), ('FRAUD_ANALYST','evidence.read'),
  ('FRAUD_ANALYST','evidence.download'), ('FRAUD_ANALYST','alert.link'),
  ('FRAUD_ANALYST','risk.generate'), ('FRAUD_ANALYST','scenario.run'),
  ('FRAUD_ANALYST','scenario.promote'), ('FRAUD_ANALYST','report.generate'),
  ('FRAUD_ANALYST','audit.read'),
  ('SOC_ANALYST','claim.read'), ('SOC_ANALYST','investigation.read'),
  ('SOC_ANALYST','finding.write'), ('SOC_ANALYST','evidence.read'),
  ('SOC_ANALYST','evidence.upload'), ('SOC_ANALYST','evidence.download'),
  ('SOC_ANALYST','alert.ingest'), ('SOC_ANALYST','alert.link'),
  ('SOC_ANALYST','scenario.run'), ('SOC_ANALYST','audit.read'),
  ('VIEWER','claim.read'), ('VIEWER','investigation.read'), ('VIEWER','evidence.read')
)
INSERT INTO role_permissions(role_id, permission_id)
SELECT r.id, p.id FROM grants g JOIN roles r ON r.code=g.role_code JOIN permissions p ON p.code=g.permission_code
ON CONFLICT DO NOTHING;

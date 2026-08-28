-- ForensiDrive PostgreSQL 16+ baseline. All timestamps are UTC timestamptz.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE investigation_status AS ENUM
  ('NEW','TRIAGE','UNDER_INVESTIGATION','WAITING_REVIEW','ESCALATED','CLOSED');
CREATE TYPE investigation_priority AS ENUM ('LOW','MEDIUM','HIGH','CRITICAL');
CREATE TYPE integrity_status AS ENUM ('PENDING','UNVERIFIED','VERIFIED','FAILED');
CREATE TYPE data_provenance AS ENUM ('OPERATIONAL','SIMULATION');

CREATE TABLE tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  oidc_subject text NOT NULL,
  email text NOT NULL,
  display_name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, oidc_subject), UNIQUE (tenant_id, email)
);
CREATE TABLE roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text UNIQUE NOT NULL);
CREATE TABLE permissions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text UNIQUE NOT NULL);
CREATE TABLE role_permissions (
  role_id uuid REFERENCES roles(id) ON DELETE CASCADE,
  permission_id uuid REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);
CREATE TABLE user_roles (
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  role_id uuid REFERENCES roles(id) ON DELETE RESTRICT,
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE parties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES tenants(id),
  kind text NOT NULL CHECK (kind IN ('PERSON','ORGANIZATION')),
  display_name text NOT NULL, national_id_ciphertext bytea, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES tenants(id),
  vin text NOT NULL CHECK (char_length(vin)=17), plate text NOT NULL,
  make text, model text, model_year integer CHECK (model_year BETWEEN 1886 AND 2200),
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (tenant_id, vin)
);
CREATE TABLE vehicle_parties (
  vehicle_id uuid REFERENCES vehicles(id), party_id uuid REFERENCES parties(id),
  relationship text NOT NULL CHECK (relationship IN ('OWNER','INSURED','DRIVER','BENEFICIARY')),
  valid_from date NOT NULL, valid_to date, PRIMARY KEY (vehicle_id, party_id, relationship, valid_from)
);
CREATE TABLE insurance_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES tenants(id),
  policy_number text NOT NULL, insurer text NOT NULL, insured_party_id uuid NOT NULL REFERENCES parties(id),
  vehicle_id uuid NOT NULL REFERENCES vehicles(id), coverage_type text NOT NULL,
  valid_from date NOT NULL, valid_to date NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, policy_number), CHECK (valid_to >= valid_from)
);
CREATE TABLE accidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES tenants(id),
  occurred_at timestamptz NOT NULL, latitude numeric(9,6), longitude numeric(9,6),
  description text, created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE display_id_counters (
  tenant_id uuid REFERENCES tenants(id), kind text NOT NULL, year integer NOT NULL,
  next_value bigint NOT NULL CHECK (next_value > 0), PRIMARY KEY (tenant_id, kind, year)
);
CREATE TABLE claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES tenants(id),
  claim_ref text NOT NULL, policy_id uuid NOT NULL REFERENCES insurance_policies(id),
  vehicle_id uuid NOT NULL REFERENCES vehicles(id), accident_id uuid REFERENCES accidents(id),
  insured_party_id uuid NOT NULL REFERENCES parties(id), status text NOT NULL,
  amount_minor bigint NOT NULL CHECK (amount_minor >= 0), currency char(3) NOT NULL,
  assigned_investigator_id uuid REFERENCES users(id), submitted_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1, UNIQUE (tenant_id, claim_ref)
);

CREATE TABLE investigations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES tenants(id),
  case_ref text NOT NULL, title text NOT NULL, status investigation_status NOT NULL DEFAULT 'NEW',
  priority investigation_priority NOT NULL, owner_id uuid NOT NULL REFERENCES users(id),
  linked_claim_id uuid REFERENCES claims(id), linked_vehicle_id uuid REFERENCES vehicles(id),
  disposition text, opened_at timestamptz NOT NULL DEFAULT now(), closed_at timestamptz,
  version integer NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE (tenant_id, case_ref)
);
CREATE UNIQUE INDEX one_active_investigation_per_claim ON investigations(linked_claim_id)
  WHERE status <> 'CLOSED' AND linked_claim_id IS NOT NULL;
CREATE TABLE investigation_members (
  investigation_id uuid REFERENCES investigations(id) ON DELETE CASCADE,
  user_id uuid REFERENCES users(id), member_role text NOT NULL, added_at timestamptz NOT NULL DEFAULT now(),
  added_by uuid NOT NULL REFERENCES users(id), PRIMARY KEY (investigation_id, user_id)
);
CREATE TABLE findings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), investigation_id uuid NOT NULL REFERENCES investigations(id),
  title text NOT NULL, description text NOT NULL, severity text NOT NULL, confidence text NOT NULL,
  provenance data_provenance NOT NULL DEFAULT 'OPERATIONAL', author_id uuid NOT NULL REFERENCES users(id),
  scenario_run_id uuid, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), investigation_id uuid NOT NULL REFERENCES investigations(id),
  author_id uuid NOT NULL REFERENCES users(id), body text NOT NULL, pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz
);

CREATE TABLE evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES tenants(id),
  evidence_ref text NOT NULL, investigation_id uuid NOT NULL REFERENCES investigations(id),
  original_filename text NOT NULL, declared_mime_type text NOT NULL, source text NOT NULL,
  acquired_by uuid NOT NULL REFERENCES users(id), acquisition_timestamp timestamptz NOT NULL,
  integrity_status integrity_status NOT NULL DEFAULT 'PENDING', classification text NOT NULL DEFAULT 'RESTRICTED',
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (tenant_id, evidence_ref)
);
CREATE TABLE evidence_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), evidence_id uuid NOT NULL REFERENCES evidence(id),
  version_no integer NOT NULL CHECK (version_no > 0), size_bytes bigint NOT NULL CHECK (size_bytes >= 0),
  sha256 char(64) NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'), detected_mime_type text NOT NULL,
  storage_provider text NOT NULL, storage_object_key text NOT NULL, object_version text,
  created_by uuid NOT NULL REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (evidence_id, version_no), UNIQUE (storage_provider, storage_object_key, object_version)
);
CREATE TABLE chain_of_custody_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), evidence_id uuid NOT NULL REFERENCES evidence(id),
  evidence_version_id uuid REFERENCES evidence_versions(id), action text NOT NULL,
  actor_id uuid REFERENCES users(id), occurred_at timestamptz NOT NULL, request_id uuid NOT NULL,
  from_party text, to_party text, purpose text, hash_at_checkpoint char(64), metadata jsonb NOT NULL DEFAULT '{}',
  previous_event_id uuid REFERENCES chain_of_custody_events(id), created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE wazuh_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES tenants(id),
  source_instance_id text NOT NULL, source_alert_id text NOT NULL, observed_at timestamptz NOT NULL,
  rule_id text NOT NULL, rule_level smallint NOT NULL CHECK (rule_level BETWEEN 0 AND 16),
  rule_description text NOT NULL, rule_groups text[] NOT NULL DEFAULT '{}', severity text NOT NULL,
  agent_id text, agent_name text, agent_ip inet, asset_id uuid REFERENCES vehicles(id),
  location text, decoder text, mitre jsonb, raw_metadata jsonb NOT NULL DEFAULT '{}',
  normalizer_version text NOT NULL, ingested_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, source_instance_id, source_alert_id)
);
CREATE TABLE investigation_alerts (
  investigation_id uuid REFERENCES investigations(id), alert_id uuid REFERENCES wazuh_alerts(id),
  linked_by uuid NOT NULL REFERENCES users(id), linked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (investigation_id, alert_id)
);

CREATE TABLE risk_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES tenants(id),
  claim_id uuid NOT NULL REFERENCES claims(id), score smallint NOT NULL CHECK (score BETWEEN 0 AND 100),
  risk_level text NOT NULL, baseline integer NOT NULL, raw_total integer NOT NULL,
  model_or_rule_version text NOT NULL, input_digest char(64) NOT NULL,
  provenance data_provenance NOT NULL DEFAULT 'OPERATIONAL', generated_at timestamptz NOT NULL DEFAULT now(),
  generated_by uuid REFERENCES users(id)
);
CREATE TABLE risk_factors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), assessment_id uuid NOT NULL REFERENCES risk_assessments(id),
  factor_type text NOT NULL, description text NOT NULL, weight integer NOT NULL, source text NOT NULL,
  confidence numeric(4,3) CHECK (confidence BETWEEN 0 AND 1), evidence_references jsonb NOT NULL DEFAULT '[]'
);

CREATE TABLE entities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES tenants(id),
  entity_type text NOT NULL, display_name text NOT NULL, attributes jsonb NOT NULL DEFAULT '{}'
);
CREATE TABLE entity_relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), investigation_id uuid NOT NULL REFERENCES investigations(id),
  from_entity_id uuid NOT NULL REFERENCES entities(id), to_entity_id uuid NOT NULL REFERENCES entities(id),
  relationship_type text NOT NULL, confidence numeric(4,3), evidence_ids uuid[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(), CHECK (from_entity_id <> to_entity_id)
);

CREATE TABLE investigation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), investigation_id uuid NOT NULL REFERENCES investigations(id),
  event_type text NOT NULL, event_timestamp timestamptz NOT NULL, source text NOT NULL,
  source_reference text NOT NULL, actor_id uuid REFERENCES users(id), title text NOT NULL,
  description text, metadata jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (investigation_id, source, source_reference, event_type)
);
CREATE INDEX investigation_timeline_order ON investigation_events
  (investigation_id, event_timestamp, id);

CREATE TABLE scenarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES tenants(id),
  name text NOT NULL, created_by uuid NOT NULL REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE scenario_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), scenario_id uuid NOT NULL REFERENCES scenarios(id),
  provenance data_provenance NOT NULL DEFAULT 'SIMULATION' CHECK (provenance = 'SIMULATION'),
  inputs jsonb NOT NULL, output jsonb NOT NULL, rule_version text NOT NULL,
  promoted_finding_id uuid REFERENCES findings(id), created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE findings ADD CONSTRAINT findings_scenario_run_fk
  FOREIGN KEY (scenario_run_id) REFERENCES scenario_runs(id);

CREATE TABLE reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), investigation_id uuid NOT NULL REFERENCES investigations(id),
  template_version text NOT NULL, input_snapshot_sha256 char(64) NOT NULL,
  storage_object_key text NOT NULL, generated_by uuid NOT NULL REFERENCES users(id),
  generated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE activity_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES tenants(id),
  investigation_id uuid REFERENCES investigations(id), actor_id uuid REFERENCES users(id),
  verb text NOT NULL, object_type text NOT NULL, object_id uuid NOT NULL,
  summary text NOT NULL, occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES tenants(id),
  actor_id uuid REFERENCES users(id), action text NOT NULL, target_type text NOT NULL,
  target_id uuid, occurred_at timestamptz NOT NULL DEFAULT now(), request_id uuid NOT NULL,
  ip inet, user_agent text, changes jsonb NOT NULL DEFAULT '[]', metadata jsonb NOT NULL DEFAULT '{}'
);
CREATE TABLE outbox_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES tenants(id),
  topic text NOT NULL, aggregate_type text NOT NULL, aggregate_id uuid NOT NULL,
  payload jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), published_at timestamptz,
  attempts integer NOT NULL DEFAULT 0
);

CREATE OR REPLACE FUNCTION reject_append_only_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION '% is append-only', TG_TABLE_NAME; END; $$;
CREATE TRIGGER custody_append_only BEFORE UPDATE OR DELETE ON chain_of_custody_events
  FOR EACH ROW EXECUTE FUNCTION reject_append_only_change();
CREATE TRIGGER audit_append_only BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION reject_append_only_change();

CREATE INDEX claims_tenant_status ON claims(tenant_id, status, submitted_at DESC);
CREATE INDEX investigations_tenant_status ON investigations(tenant_id, status, updated_at DESC);
CREATE INDEX alerts_tenant_observed ON wazuh_alerts(tenant_id, observed_at DESC);
CREATE INDEX risk_claim_generated ON risk_assessments(claim_id, generated_at DESC);
CREATE INDEX audit_target_time ON audit_logs(tenant_id, target_type, target_id, occurred_at DESC);


-- ============================================================================
-- ProudLineage Version 3.0 — Core PostgreSQL Schema
-- Four Separated Graph Domains, Immutable Assertions, Temporal Edges,
-- Bilingual BCP 47 Names, Privacy/Compliance Ledgers & Transactional Outbox
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Enumerations
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE vault_role AS ENUM ('STEWARD', 'EDITOR', 'CONTRIBUTOR', 'VIEWER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE branch_scope AS ENUM ('ALL', 'BRANCH_ONLY');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE gender_type AS ENUM ('M', 'F', 'X', 'U');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE living_status_type AS ENUM ('LIVING', 'DECEASED', 'UNKNOWN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE privacy_class_type AS ENUM ('PUBLIC_DECEASED', 'FAMILY_LIVING', 'BRANCH_ONLY', 'ONLY_ME');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE name_role_type AS ENUM ('BIRTH', 'MARRIED', 'MAIDEN', 'NICKNAME', 'HONORIFIC', 'CLAN_OR_GOTRA');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE graph_domain_type AS ENUM ('BIO_PARENTAGE', 'LEGAL_SOCIAL', 'PARTNERSHIP');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE relationship_type AS ENUM (
    'BIO_PARENT_OF',
    'ADOPTIVE_PARENT_OF',
    'STEP_PARENT_OF',
    'FOSTER_PARENT_OF',
    'GUARDIAN_OF',
    'SPOUSE_OF',
    'PARTNER_OF'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE historical_status_type AS ENUM (
    'ACTIVE',
    'ENDED_DIVORCE',
    'ENDED_DEATH',
    'ENDED_SEPARATION',
    'SUPERSEDED',
    'DISPUTED'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE date_qualifier_type AS ENUM ('EXACT', 'ABT', 'BEF', 'AFT', 'BET');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE assertion_status_type AS ENUM ('PROPOSED', 'ACCEPTED', 'DISPUTED', 'REJECTED', 'REVOKED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE assertion_source_type AS ENUM ('MANUAL', 'VOICE_AI', 'GEDCOM', 'CONFLICT_OCC');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE life_event_type AS ENUM ('BIRTH', 'MARRIAGE', 'MIGRATION', 'GRADUATION', 'MEMORIAL', 'CUSTOM');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE consent_purpose_type AS ENUM (
    'VAULT_SERVICE_CONTRACT',
    'VOICE_CAPTURE_STORAGE',
    'CLOUD_AI_ASR_LLM',
    'ALL_PARTY_RECORDING',
    'MARKETING'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE subscription_tier_type AS ENUM ('FREE', 'INDIVIDUAL', 'HOUSEHOLD_VAULT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE subscription_status_type AS ENUM ('ACTIVE', 'PAST_DUE', 'CANCELLED_READ_ONLY', 'TRIAL');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- Users & Authentication (Passwordless OTP, Passkeys, OAuth; Zero Passwords)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_e164 TEXT UNIQUE,
  email TEXT UNIQUE,
  display_name TEXT NOT NULL,
  preferred_locale TEXT NOT NULL DEFAULT 'en-IN',
  is_adult_verified BOOLEAN NOT NULL DEFAULT FALSE,
  adult_verification_method TEXT, -- 'DIGILOCKER_VIRTUAL_TOKEN' | 'SELF_ATTESTED_18_PLUS' | 'GUARDIAN_ATTESTED'
  birth_year INT,
  passkey_credentials JSONB NOT NULL DEFAULT '[]'::jsonb,
  totp_secret_encrypted TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_not_minor CHECK (birth_year IS NULL OR (EXTRACT(YEAR FROM NOW()) - birth_year) >= 18)
);

CREATE TABLE IF NOT EXISTS otp_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  destination TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('WHATSAPP', 'SMS', 'EMAIL')),
  code_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  family_id UUID NOT NULL,
  revoked_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- Vaults & Membership ACLs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vaults (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  graph_version BIGINT NOT NULL DEFAULT 1,
  terminology_pack TEXT NOT NULL DEFAULT 'hi-IN-north',
  dialect_overrides JSONB NOT NULL DEFAULT '{}'::jsonb,
  display_qualifier_mode TEXT NOT NULL DEFAULT 'SOCIAL_TITLE' CHECK (display_qualifier_mode IN ('SOCIAL_TITLE', 'DISTINGUISH_QUALIFIER')),
  subscription_tier subscription_tier_type NOT NULL DEFAULT 'FREE',
  subscription_status subscription_status_type NOT NULL DEFAULT 'ACTIVE',
  billing_market TEXT NOT NULL DEFAULT 'IN' CHECK (billing_market IN ('IN', 'GL')),
  data_region TEXT NOT NULL DEFAULT 'ap-south-1',
  encrypted_dek TEXT NOT NULL, -- Envelope encryption DEK wrapped by KMS master key
  ai_minutes_quota INT NOT NULL DEFAULT 0,
  ai_minutes_used INT NOT NULL DEFAULT 0,
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- Persons (with OCC version_id, Privacy Classification, Twins & Tombstoning)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS persons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id UUID NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
  version_id BIGINT NOT NULL DEFAULT 1,
  gender gender_type NOT NULL DEFAULT 'U',
  living_status living_status_type NOT NULL DEFAULT 'UNKNOWN',
  privacy_class privacy_class_type NOT NULL DEFAULT 'FAMILY_LIVING',
  birth_date DATE,
  birth_date_qualifier date_qualifier_type DEFAULT 'EXACT',
  birth_date_phrase TEXT,
  death_date DATE,
  death_date_qualifier date_qualifier_type DEFAULT 'EXACT',
  death_date_phrase TEXT,
  birth_order_ordinal INT CHECK (birth_order_ordinal IS NULL OR birth_order_ordinal > 0),
  hometown TEXT,
  is_minor BOOLEAN NOT NULL DEFAULT FALSE,
  guardian_user_id UUID REFERENCES users(id),
  claimed_by_user_id UUID REFERENCES users(id),
  merged_into_person_id UUID REFERENCES persons(id),
  tombstoned_at TIMESTAMPTZ,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT minor_requires_restricted_privacy CHECK (
    NOT is_minor OR privacy_class IN ('BRANCH_ONLY', 'ONLY_ME')
  )
);

CREATE INDEX IF NOT EXISTS idx_persons_vault ON persons(vault_id) WHERE merged_into_person_id IS NULL;

CREATE TABLE IF NOT EXISTS vault_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id UUID NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role vault_role NOT NULL DEFAULT 'VIEWER',
  branch_scope branch_scope NOT NULL DEFAULT 'ALL',
  branch_root_person_id UUID REFERENCES persons(id) ON DELETE SET NULL,
  person_id UUID REFERENCES persons(id) ON DELETE SET NULL,
  two_fa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  invited_by UUID REFERENCES users(id),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (vault_id, user_id)
);

-- ----------------------------------------------------------------------------
-- Bilingual / Regional Person Names (BCP 47 + GEDCOM 7.0 TRAN/LANG)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS person_names (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id UUID NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
  person_id UUID NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
  name_type name_role_type NOT NULL DEFAULT 'BIRTH',
  lang_script TEXT NOT NULL DEFAULT 'en', -- e.g. en, hi-Deva, hi-Latn, mr-Deva, gu-Gujr, ta-Taml, pa-Guru
  full_name TEXT NOT NULL,
  given_name TEXT,
  surname TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_person_names_person ON person_names(vault_id, person_id);

-- ----------------------------------------------------------------------------
-- Immutable Append-Only Assertions & Human Review Ledger
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assertions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id UUID NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('PERSON', 'RELATIONSHIP', 'LIFE_EVENT', 'RELATIVE_AGE')),
  entity_id UUID,
  field_name TEXT NOT NULL,
  proposed_value JSONB NOT NULL,
  status assertion_status_type NOT NULL DEFAULT 'PROPOSED',
  source_type assertion_source_type NOT NULL DEFAULT 'MANUAL',
  voice_memory_id UUID,
  transcript_span_start_ms INT,
  transcript_span_end_ms INT,
  transcript_verbatim TEXT,
  confidence_score NUMERIC(4,3),
  expected_version_id BIGINT,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT ai_assertion_requires_verbatim_span CHECK (
    source_type <> 'VOICE_AI' OR (
      voice_memory_id IS NOT NULL
      AND transcript_span_start_ms IS NOT NULL
      AND transcript_span_end_ms IS NOT NULL
      AND transcript_verbatim IS NOT NULL
      AND length(trim(transcript_verbatim)) > 0
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_assertions_vault_status ON assertions(vault_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS assertion_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id UUID NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
  assertion_id UUID NOT NULL REFERENCES assertions(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES users(id),
  decision assertion_status_type NOT NULL CHECK (decision IN ('ACCEPTED', 'DISPUTED', 'REJECTED', 'REVOKED')),
  comment TEXT,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- Relationships: Four Separated Graph Domains + Temporal Edges
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id UUID NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
  version_id BIGINT NOT NULL DEFAULT 1,
  graph_domain graph_domain_type NOT NULL,
  rel_type relationship_type NOT NULL,
  from_person_id UUID NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
  to_person_id UUID NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
  historical_status historical_status_type NOT NULL DEFAULT 'ACTIVE',
  effective_from DATE,
  effective_from_qualifier date_qualifier_type DEFAULT 'EXACT',
  effective_from_phrase TEXT,
  effective_to DATE,
  effective_to_qualifier date_qualifier_type DEFAULT 'EXACT',
  source_assertion_id UUID REFERENCES assertions(id),
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT no_self_relationship CHECK (from_person_id <> to_person_id),
  CONSTRAINT domain_rel_type_match CHECK (
    (graph_domain = 'BIO_PARENTAGE' AND rel_type = 'BIO_PARENT_OF') OR
    (graph_domain = 'LEGAL_SOCIAL' AND rel_type IN ('ADOPTIVE_PARENT_OF', 'STEP_PARENT_OF', 'FOSTER_PARENT_OF', 'GUARDIAN_OF')) OR
    (graph_domain = 'PARTNERSHIP' AND rel_type IN ('SPOUSE_OF', 'PARTNER_OF'))
  ),
  CONSTRAINT partnership_canonical_uuid_order CHECK (
    graph_domain <> 'PARTNERSHIP' OR from_person_id < to_person_id
  )
);

CREATE INDEX IF NOT EXISTS idx_relationships_vault_domain ON relationships(vault_id, graph_domain, historical_status);
CREATE INDEX IF NOT EXISTS idx_relationships_from ON relationships(vault_id, from_person_id);
CREATE INDEX IF NOT EXISTS idx_relationships_to ON relationships(vault_id, to_person_id);

-- Domain-specific PostgreSQL triggers:
-- 1. BIO_PARENTAGE: Strict DAG acyclicity + max 2 ACTIVE accepted biological parents
-- 2. LEGAL_SOCIAL: Acyclic within same role
CREATE OR REPLACE FUNCTION enforce_relationship_domain_invariants()
RETURNS TRIGGER AS $$
DECLARE
  has_cycle BOOLEAN;
  bio_parent_count INT;
BEGIN
  IF NEW.graph_domain = 'BIO_PARENTAGE' AND NEW.historical_status = 'ACTIVE' THEN
    -- Check max 2 accepted biological parents for to_person_id
    SELECT COUNT(*) INTO bio_parent_count
    FROM relationships
    WHERE vault_id = NEW.vault_id
      AND graph_domain = 'BIO_PARENTAGE'
      AND to_person_id = NEW.to_person_id
      AND historical_status = 'ACTIVE'
      AND id <> NEW.id;

    IF bio_parent_count >= 2 THEN
      RAISE EXCEPTION 'BIO_PARENTAGE cardinality violation: person % already has 2 active biological parents (mark disputed instead)', NEW.to_person_id;
    END IF;

    -- Check strict DAG acyclicity: from_person_id cannot be a descendant of to_person_id
    WITH RECURSIVE descendants AS (
      SELECT to_person_id AS pid
      FROM relationships
      WHERE vault_id = NEW.vault_id
        AND graph_domain = 'BIO_PARENTAGE'
        AND historical_status = 'ACTIVE'
        AND from_person_id = NEW.to_person_id
        AND id <> NEW.id
      UNION
      SELECT r.to_person_id
      FROM relationships r
      INNER JOIN descendants d ON r.from_person_id = d.pid
      WHERE r.vault_id = NEW.vault_id
        AND r.graph_domain = 'BIO_PARENTAGE'
        AND r.historical_status = 'ACTIVE'
        AND r.id <> NEW.id
    )
    SELECT EXISTS (SELECT 1 FROM descendants WHERE pid = NEW.from_person_id) INTO has_cycle;

    IF has_cycle THEN
      RAISE EXCEPTION 'BIO_PARENTAGE cycle violation: % cannot be an ancestor of %', NEW.from_person_id, NEW.to_person_id;
    END IF;
  ELSIF NEW.graph_domain = 'LEGAL_SOCIAL' AND NEW.historical_status = 'ACTIVE' THEN
    WITH RECURSIVE role_descendants AS (
      SELECT to_person_id AS pid
      FROM relationships
      WHERE vault_id = NEW.vault_id
        AND graph_domain = 'LEGAL_SOCIAL'
        AND rel_type = NEW.rel_type
        AND historical_status = 'ACTIVE'
        AND from_person_id = NEW.to_person_id
        AND id <> NEW.id
      UNION
      SELECT r.to_person_id
      FROM relationships r
      INNER JOIN role_descendants d ON r.from_person_id = d.pid
      WHERE r.vault_id = NEW.vault_id
        AND r.graph_domain = 'LEGAL_SOCIAL'
        AND r.rel_type = NEW.rel_type
        AND r.historical_status = 'ACTIVE'
        AND r.id <> NEW.id
    )
    SELECT EXISTS (SELECT 1 FROM role_descendants WHERE pid = NEW.from_person_id) INTO has_cycle;

    IF has_cycle THEN
      RAISE EXCEPTION 'LEGAL_SOCIAL cycle violation within role %', NEW.rel_type;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_relationship_domain ON relationships;
CREATE TRIGGER trg_enforce_relationship_domain
  BEFORE INSERT OR UPDATE ON relationships
  FOR EACH ROW
  EXECUTE FUNCTION enforce_relationship_domain_invariants();

-- Pairwise Relative Age Assertions (essential when elder birth dates are unknown)
CREATE TABLE IF NOT EXISTS relative_age_assertions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id UUID NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
  older_person_id UUID NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
  younger_person_id UUID NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
  status assertion_status_type NOT NULL DEFAULT 'ACCEPTED',
  source_assertion_id UUID REFERENCES assertions(id),
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT distinct_relative_age CHECK (older_person_id <> younger_person_id),
  UNIQUE (vault_id, older_person_id, younger_person_id)
);

-- Derived Kinship Cache (per vault.graph_version)
CREATE TABLE IF NOT EXISTS derived_kinship_cache (
  vault_id UUID NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
  graph_version BIGINT NOT NULL,
  anchor_person_id UUID NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
  target_person_id UUID NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
  terminology_pack TEXT NOT NULL,
  resolution_payload JSONB NOT NULL,
  computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (vault_id, graph_version, anchor_person_id, target_person_id, terminology_pack)
);

-- ----------------------------------------------------------------------------
-- Family Timeline, Life Events & Opus 24kbps Voice Memories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS life_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id UUID NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
  person_id UUID NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
  event_type life_event_type NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  event_date DATE,
  date_qualifier date_qualifier_type DEFAULT 'EXACT',
  date_phrase TEXT,
  location TEXT,
  media_r2_key TEXT,
  privacy_class privacy_class_type NOT NULL DEFAULT 'FAMILY_LIVING',
  source_assertion_id UUID REFERENCES assertions(id),
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_life_events_vault_date ON life_events(vault_id, event_date DESC);

-- NOTE: Explicitly prohibits biometric voiceprints or speaker-embedding vectors (GDPR Art. 9 / IL BIPA)
CREATE TABLE IF NOT EXISTS voice_memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id UUID NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
  person_id UUID NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
  recorded_by_user_id UUID NOT NULL REFERENCES users(id),
  r2_object_key TEXT NOT NULL,
  codec TEXT NOT NULL DEFAULT 'opus_24kbps_m4a',
  duration_ms INT NOT NULL DEFAULT 0 CHECK (duration_ms >= 0 AND duration_ms <= 900000), -- max 15 mins in Phase 1
  size_bytes BIGINT NOT NULL DEFAULT 0,
  prompt_id TEXT,
  prompt_text TEXT,
  all_party_consent_attested BOOLEAN NOT NULL DEFAULT FALSE,
  consent_participants JSONB NOT NULL DEFAULT '[]'::jsonb,
  cloud_ai_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  asr_provider TEXT,
  transcript_status TEXT NOT NULL DEFAULT 'UPLOADED' CHECK (transcript_status IN ('UPLOADED', 'QUEUED', 'COMPLETED', 'FAILED_DLQ', 'REVOKED')),
  transcript_text TEXT,
  transcript_segments JSONB NOT NULL DEFAULT '[]'::jsonb,
  privacy_class privacy_class_type NOT NULL DEFAULT 'FAMILY_LIVING',
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT voice_requires_all_party_consent CHECK (all_party_consent_attested = TRUE)
);

-- ----------------------------------------------------------------------------
-- Multi-Hop Family Invites (K0 / K1 / K2 Tracking & Zero-Install Preview)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id UUID NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
  target_person_id UUID NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
  inviter_person_id UUID REFERENCES persons(id),
  inviter_user_id UUID NOT NULL REFERENCES users(id),
  token_hash TEXT NOT NULL UNIQUE,
  role vault_role NOT NULL DEFAULT 'CONTRIBUTOR',
  branch_scope branch_scope NOT NULL DEFAULT 'ALL',
  branch_root_person_id UUID REFERENCES persons(id),
  consented_voice_memory_id UUID REFERENCES voice_memories(id),
  computed_kinship_preview JSONB NOT NULL DEFAULT '{}'::jsonb,
  hop_depth INT NOT NULL DEFAULT 0,
  claimed_by_user_id UUID REFERENCES users(id),
  claimed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- Privacy, Compliance, Takedowns, Successor Nominations & GEDCOM Staging
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  vault_id UUID REFERENCES vaults(id) ON DELETE SET NULL,
  purpose consent_purpose_type NOT NULL,
  granted BOOLEAN NOT NULL,
  policy_version TEXT NOT NULL,
  notice_locale TEXT NOT NULL DEFAULT 'en',
  ip_hash TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Public "Remove First, Resolve Later" Takedown Portal (24h ack / 72h resolve SLA)
CREATE TABLE IF NOT EXISTS takedown_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id UUID REFERENCES vaults(id) ON DELETE SET NULL,
  person_id UUID REFERENCES persons(id) ON DELETE SET NULL,
  claimant_name TEXT NOT NULL,
  claimant_contact TEXT NOT NULL,
  relationship_claim TEXT,
  request_type TEXT NOT NULL CHECK (request_type IN ('SUPPRESS_PROFILE', 'CRYPTOGRAPHIC_ERASURE', 'MINOR_MEDIA_REMOVAL')),
  status TEXT NOT NULL DEFAULT 'ACKNOWLEDGED' CHECK (status IN ('ACKNOWLEDGED', 'IN_REVIEW', 'RESOLVED_ERASED', 'RESOLVED_SUPPRESSED', 'REJECTED')),
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  sla_due_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '72 hours'),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- DPDP Act Section 14 / Rule 14(4) Vault Successor Nomination & Bereavement Transfer
CREATE TABLE IF NOT EXISTS vault_successors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id UUID NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
  nominated_by_user_id UUID NOT NULL REFERENCES users(id),
  successor_user_id UUID REFERENCES users(id),
  successor_contact TEXT NOT NULL,
  successor_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PENDING_TRANSFER', 'TRANSFERRED', 'REVOKED')),
  transfer_initiated_at TIMESTAMPTZ,
  transferred_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Isolated Compliance Audit Store (CERT-In 180-day + DPDP Rule 8(3) 1-year retention)
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  vault_id UUID,
  actor_user_id UUID,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  ip_hash TEXT,
  ntp_synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  retention_until TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '365 days'),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS gedcom_import_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id UUID NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL REFERENCES users(id),
  source_filename TEXT NOT NULL,
  gedcom_version TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'STAGED' CHECK (status IN ('STAGED', 'DEDUP_READY', 'COMMITTED', 'DISCARDED')),
  validation_warnings JSONB NOT NULL DEFAULT '[]'::jsonb,
  summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  committed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS gedcom_staging_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES gedcom_import_batches(id) ON DELETE CASCADE,
  vault_id UUID NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
  xref_id TEXT NOT NULL,
  record_type TEXT NOT NULL CHECK (record_type IN ('INDI', 'FAM')),
  parsed_payload JSONB NOT NULL,
  matched_person_id UUID REFERENCES persons(id),
  match_probability NUMERIC(4,3),
  resolution_action TEXT NOT NULL DEFAULT 'CREATE_NEW' CHECK (resolution_action IN ('CREATE_NEW', 'MERGE_EXISTING', 'SKIP'))
);

-- Transactional Outbox & Idempotency & Telemetry
CREATE TABLE IF NOT EXISTS domain_outbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id UUID,
  idempotency_key TEXT NOT NULL UNIQUE,
  job_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSING', 'DONE', 'DLQ')),
  attempts INT NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_domain_outbox_poll ON domain_outbox(status, next_attempt_at) WHERE status IN ('PENDING', 'PROCESSING');

CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT NOT NULL,
  method TEXT NOT NULL,
  path TEXT NOT NULL,
  user_id UUID,
  status_code INT NOT NULL,
  response_body JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (key, method, path)
);

CREATE TABLE IF NOT EXISTS telemetry_events (
  id BIGSERIAL PRIMARY KEY,
  vault_id UUID,
  user_id UUID,
  event_name TEXT NOT NULL,
  channel TEXT,
  utm_source TEXT,
  properties JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

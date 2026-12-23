-- ============================================================================
-- ProudLineage Version 3.0 — PostgreSQL Row-Level Security (RLS)
-- Defense-in-depth tenant (vault_id), branch (BRANCH_ONLY), and privacy_class
-- isolation enforced inside PostgreSQL.
-- Session variables set per transaction via SET LOCAL:
--   app.current_vault_id
--   app.current_user_id
--   app.current_role ('STEWARD' | 'EDITOR' | 'CONTRIBUTOR' | 'VIEWER')
--   app.current_branch_scope ('ALL' | 'BRANCH_ONLY')
--   app.current_branch_root_id
--   app.bypass_rls ('on' ONLY for explicit system migrations/takedowns)
-- ============================================================================

CREATE OR REPLACE FUNCTION pl_is_system_bypass() RETURNS BOOLEAN AS $$
BEGIN
  RETURN current_setting('app.bypass_rls', true) = 'on';
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION pl_current_vault_id() RETURNS UUID AS $$
BEGIN
  RETURN NULLIF(current_setting('app.current_vault_id', true), '')::uuid;
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION pl_current_user_id() RETURNS UUID AS $$
BEGIN
  RETURN NULLIF(current_setting('app.current_user_id', true), '')::uuid;
END;
$$ LANGUAGE plpgsql STABLE;

-- Enable RLS on tenant-scoped tables
ALTER TABLE persons ENABLE ROW LEVEL SECURITY;
ALTER TABLE person_names ENABLE ROW LEVEL SECURITY;
ALTER TABLE relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE relative_age_assertions ENABLE ROW LEVEL SECURITY;
ALTER TABLE assertions ENABLE ROW LEVEL SECURITY;
ALTER TABLE assertion_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE life_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice_memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE invites ENABLE ROW LEVEL SECURITY;

-- Persons RLS Policy
DROP POLICY IF EXISTS persons_tenant_privacy_policy ON persons;
CREATE POLICY persons_tenant_privacy_policy ON persons
  USING (
    pl_is_system_bypass()
    OR (
      vault_id = pl_current_vault_id()
      AND (
        -- ONLY_ME visible strictly to creator or claimed user
        privacy_class <> 'ONLY_ME'
        OR created_by = pl_current_user_id()
        OR claimed_by_user_id = pl_current_user_id()
      )
      AND (
        -- BRANCH_ONLY enforcement when member is scoped to a branch
        COALESCE(current_setting('app.current_branch_scope', true), 'ALL') = 'ALL'
        OR privacy_class = 'PUBLIC_DECEASED'
        OR created_by = pl_current_user_id()
        OR id = NULLIF(current_setting('app.current_branch_root_id', true), '')::uuid
        OR EXISTS (
          SELECT 1 FROM relationships r
          WHERE r.vault_id = persons.vault_id
            AND r.historical_status = 'ACTIVE'
            AND (
              (r.from_person_id = NULLIF(current_setting('app.current_branch_root_id', true), '')::uuid AND r.to_person_id = persons.id)
              OR (r.to_person_id = NULLIF(current_setting('app.current_branch_root_id', true), '')::uuid AND r.from_person_id = persons.id)
            )
        )
      )
    )
  )
  WITH CHECK (
    pl_is_system_bypass()
    OR (
      vault_id = pl_current_vault_id()
      AND COALESCE(current_setting('app.current_role', true), 'VIEWER') IN ('STEWARD', 'EDITOR', 'CONTRIBUTOR')
    )
  );

-- Person Names RLS
DROP POLICY IF EXISTS person_names_tenant_policy ON person_names;
CREATE POLICY person_names_tenant_policy ON person_names
  USING (pl_is_system_bypass() OR vault_id = pl_current_vault_id())
  WITH CHECK (
    pl_is_system_bypass()
    OR (
      vault_id = pl_current_vault_id()
      AND COALESCE(current_setting('app.current_role', true), 'VIEWER') IN ('STEWARD', 'EDITOR', 'CONTRIBUTOR')
    )
  );

-- Relationships RLS
DROP POLICY IF EXISTS relationships_tenant_policy ON relationships;
CREATE POLICY relationships_tenant_policy ON relationships
  USING (pl_is_system_bypass() OR vault_id = pl_current_vault_id())
  WITH CHECK (
    pl_is_system_bypass()
    OR (
      vault_id = pl_current_vault_id()
      AND COALESCE(current_setting('app.current_role', true), 'VIEWER') IN ('STEWARD', 'EDITOR', 'CONTRIBUTOR')
    )
  );

-- Relative Age Assertions RLS
DROP POLICY IF EXISTS relative_age_tenant_policy ON relative_age_assertions;
CREATE POLICY relative_age_tenant_policy ON relative_age_assertions
  USING (pl_is_system_bypass() OR vault_id = pl_current_vault_id())
  WITH CHECK (
    pl_is_system_bypass()
    OR (
      vault_id = pl_current_vault_id()
      AND COALESCE(current_setting('app.current_role', true), 'VIEWER') IN ('STEWARD', 'EDITOR', 'CONTRIBUTOR')
    )
  );

-- Assertions RLS
DROP POLICY IF EXISTS assertions_tenant_policy ON assertions;
CREATE POLICY assertions_tenant_policy ON assertions
  USING (pl_is_system_bypass() OR vault_id = pl_current_vault_id())
  WITH CHECK (
    pl_is_system_bypass()
    OR (
      vault_id = pl_current_vault_id()
      AND COALESCE(current_setting('app.current_role', true), 'VIEWER') IN ('STEWARD', 'EDITOR', 'CONTRIBUTOR')
    )
  );

-- Assertion Reviews RLS (STEWARD / EDITOR only)
DROP POLICY IF EXISTS assertion_reviews_tenant_policy ON assertion_reviews;
CREATE POLICY assertion_reviews_tenant_policy ON assertion_reviews
  USING (pl_is_system_bypass() OR vault_id = pl_current_vault_id())
  WITH CHECK (
    pl_is_system_bypass()
    OR (
      vault_id = pl_current_vault_id()
      AND COALESCE(current_setting('app.current_role', true), 'VIEWER') IN ('STEWARD', 'EDITOR')
    )
  );

-- Life Events RLS
DROP POLICY IF EXISTS life_events_tenant_policy ON life_events;
CREATE POLICY life_events_tenant_policy ON life_events
  USING (
    pl_is_system_bypass()
    OR (
      vault_id = pl_current_vault_id()
      AND (privacy_class <> 'ONLY_ME' OR created_by = pl_current_user_id())
    )
  )
  WITH CHECK (
    pl_is_system_bypass()
    OR (
      vault_id = pl_current_vault_id()
      AND COALESCE(current_setting('app.current_role', true), 'VIEWER') IN ('STEWARD', 'EDITOR', 'CONTRIBUTOR')
    )
  );

-- Voice Memories RLS
DROP POLICY IF EXISTS voice_memories_tenant_policy ON voice_memories;
CREATE POLICY voice_memories_tenant_policy ON voice_memories
  USING (
    pl_is_system_bypass()
    OR (
      vault_id = pl_current_vault_id()
      AND revoked_at IS NULL
      AND (privacy_class <> 'ONLY_ME' OR recorded_by_user_id = pl_current_user_id())
    )
  )
  WITH CHECK (
    pl_is_system_bypass()
    OR (
      vault_id = pl_current_vault_id()
      AND COALESCE(current_setting('app.current_role', true), 'VIEWER') IN ('STEWARD', 'EDITOR', 'CONTRIBUTOR')
    )
  );

-- Invites RLS
DROP POLICY IF EXISTS invites_tenant_policy ON invites;
CREATE POLICY invites_tenant_policy ON invites
  USING (pl_is_system_bypass() OR vault_id = pl_current_vault_id())
  WITH CHECK (
    pl_is_system_bypass()
    OR (
      vault_id = pl_current_vault_id()
      AND COALESCE(current_setting('app.current_role', true), 'VIEWER') IN ('STEWARD', 'EDITOR')
    )
  );

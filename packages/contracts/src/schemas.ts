import { z } from 'zod';

// ---------------------------------------------------------------------------
// Core Enumerations (Aligned with PostgreSQL & GEDCOM 7.0)
// ---------------------------------------------------------------------------
export const VaultRoleSchema = z.enum(['STEWARD', 'EDITOR', 'CONTRIBUTOR', 'VIEWER']);
export type VaultRole = z.infer<typeof VaultRoleSchema>;

export const BranchScopeSchema = z.enum(['ALL', 'BRANCH_ONLY']);
export type BranchScope = z.infer<typeof BranchScopeSchema>;

export const GenderSchema = z.enum(['M', 'F', 'X', 'U']);
export type Gender = z.infer<typeof GenderSchema>;

export const LivingStatusSchema = z.enum(['LIVING', 'DECEASED', 'UNKNOWN']);
export type LivingStatus = z.infer<typeof LivingStatusSchema>;

export const PrivacyClassSchema = z.enum([
  'PUBLIC_DECEASED',
  'FAMILY_LIVING',
  'BRANCH_ONLY',
  'ONLY_ME',
]);
export type PrivacyClass = z.infer<typeof PrivacyClassSchema>;

export const NameRoleSchema = z.enum([
  'BIRTH',
  'MARRIED',
  'MAIDEN',
  'NICKNAME',
  'HONORIFIC',
  'CLAN_OR_GOTRA',
]);
export type NameRole = z.infer<typeof NameRoleSchema>;

export const Bcp47LangScriptSchema = z.enum([
  'en',
  'hi-Deva',
  'hi-Latn',
  'mr-Deva',
  'gu-Gujr',
  'ta-Taml',
  'pa-Guru',
]);
export type Bcp47LangScript = z.infer<typeof Bcp47LangScriptSchema>;

export const GraphDomainSchema = z.enum(['BIO_PARENTAGE', 'LEGAL_SOCIAL', 'PARTNERSHIP']);
export type GraphDomain = z.infer<typeof GraphDomainSchema>;

export const RelationshipTypeSchema = z.enum([
  'BIO_PARENT_OF',
  'ADOPTIVE_PARENT_OF',
  'STEP_PARENT_OF',
  'FOSTER_PARENT_OF',
  'GUARDIAN_OF',
  'SPOUSE_OF',
  'PARTNER_OF',
]);
export type RelationshipType = z.infer<typeof RelationshipTypeSchema>;

export const HistoricalStatusSchema = z.enum([
  'ACTIVE',
  'ENDED_DIVORCE',
  'ENDED_DEATH',
  'ENDED_SEPARATION',
  'SUPERSEDED',
  'DISPUTED',
]);
export type HistoricalStatus = z.infer<typeof HistoricalStatusSchema>;

export const DateQualifierSchema = z.enum(['EXACT', 'ABT', 'BEF', 'AFT', 'BET']);
export type DateQualifier = z.infer<typeof DateQualifierSchema>;

export const AssertionStatusSchema = z.enum([
  'PROPOSED',
  'ACCEPTED',
  'DISPUTED',
  'REJECTED',
  'REVOKED',
]);
export type AssertionStatus = z.infer<typeof AssertionStatusSchema>;

export const AssertionSourceSchema = z.enum(['MANUAL', 'VOICE_AI', 'GEDCOM', 'CONFLICT_OCC']);
export type AssertionSource = z.infer<typeof AssertionSourceSchema>;

export const TerminologyPackIdSchema = z.enum([
  'hi-IN-north',
  'hi-IN-bihari',
  'en-IN',
  'mr-IN',
  'gu-IN',
  'ta-IN',
  'pa-IN',
]);
export type TerminologyPackId = z.infer<typeof TerminologyPackIdSchema>;

export const DisplayQualifierModeSchema = z.enum(['SOCIAL_TITLE', 'DISTINGUISH_QUALIFIER']);
export type DisplayQualifierMode = z.infer<typeof DisplayQualifierModeSchema>;

// ---------------------------------------------------------------------------
// Domain Entities & API Request/Response Contracts
// ---------------------------------------------------------------------------
export const PersonNameInputSchema = z.object({
  id: z.string().uuid().optional(),
  name_type: NameRoleSchema.default('BIRTH'),
  lang_script: z.string().min(2).max(20).default('en'),
  full_name: z.string().min(1).max(200),
  given_name: z.string().max(120).nullable().optional(),
  surname: z.string().max(120).nullable().optional(),
  is_primary: z.boolean().default(false),
});
export type PersonNameInput = z.infer<typeof PersonNameInputSchema>;

export const PersonSchema = z.object({
  id: z.string().uuid(),
  vault_id: z.string().uuid(),
  version_id: z.number().int().positive(),
  gender: GenderSchema,
  living_status: LivingStatusSchema,
  privacy_class: PrivacyClassSchema,
  birth_date: z.string().nullable().optional(),
  birth_date_qualifier: DateQualifierSchema.nullable().optional(),
  birth_date_phrase: z.string().nullable().optional(),
  death_date: z.string().nullable().optional(),
  death_date_qualifier: DateQualifierSchema.nullable().optional(),
  death_date_phrase: z.string().nullable().optional(),
  birth_order_ordinal: z.number().int().positive().nullable().optional(),
  hometown: z.string().nullable().optional(),
  is_minor: z.boolean().default(false),
  guardian_user_id: z.string().uuid().nullable().optional(),
  merged_into_person_id: z.string().uuid().nullable().optional(),
  tombstoned_at: z.string().nullable().optional(),
  names: z.array(PersonNameInputSchema).default([]),
});
export type Person = z.infer<typeof PersonSchema>;

export const CreatePersonRequestSchema = z
  .object({
    gender: GenderSchema.default('U'),
    living_status: LivingStatusSchema.default('UNKNOWN'),
    privacy_class: PrivacyClassSchema.default('FAMILY_LIVING'),
    birth_date: z.string().nullable().optional(),
    birth_date_qualifier: DateQualifierSchema.optional(),
    birth_date_phrase: z.string().nullable().optional(),
    death_date: z.string().nullable().optional(),
    birth_order_ordinal: z.number().int().positive().nullable().optional(),
    hometown: z.string().max(200).nullable().optional(),
    is_minor: z.boolean().default(false),
    guardian_attestation: z.boolean().default(false),
    names: z.array(PersonNameInputSchema).min(1),
  })
  .refine(
    (data) => !data.is_minor || (data.guardian_attestation && (data.privacy_class === 'BRANCH_ONLY' || data.privacy_class === 'ONLY_ME')),
    {
      message: 'Minor profiles require parent/guardian attestation and BRANCH_ONLY or ONLY_ME privacy.',
    },
  );

export const UpdatePersonRequestSchema = z.object({
  expected_version_id: z.number().int().positive(),
  gender: GenderSchema.optional(),
  living_status: LivingStatusSchema.optional(),
  privacy_class: PrivacyClassSchema.optional(),
  birth_date: z.string().nullable().optional(),
  birth_date_qualifier: DateQualifierSchema.optional(),
  birth_date_phrase: z.string().nullable().optional(),
  death_date: z.string().nullable().optional(),
  birth_order_ordinal: z.number().int().positive().nullable().optional(),
  hometown: z.string().max(200).nullable().optional(),
  names: z.array(PersonNameInputSchema).optional(),
  note: z.string().max(500).optional(),
});

export const RelationshipSchema = z.object({
  id: z.string().uuid(),
  vault_id: z.string().uuid(),
  version_id: z.number().int().positive(),
  graph_domain: GraphDomainSchema,
  rel_type: RelationshipTypeSchema,
  from_person_id: z.string().uuid(),
  to_person_id: z.string().uuid(),
  historical_status: HistoricalStatusSchema,
  effective_from: z.string().nullable().optional(),
  effective_from_qualifier: DateQualifierSchema.nullable().optional(),
  effective_from_phrase: z.string().nullable().optional(),
  effective_to: z.string().nullable().optional(),
  source_assertion_id: z.string().uuid().nullable().optional(),
});
export type Relationship = z.infer<typeof RelationshipSchema>;

export const CreateRelationshipRequestSchema = z.object({
  graph_domain: GraphDomainSchema,
  rel_type: RelationshipTypeSchema,
  from_person_id: z.string().uuid(),
  to_person_id: z.string().uuid(),
  historical_status: HistoricalStatusSchema.default('ACTIVE'),
  effective_from: z.string().nullable().optional(),
  effective_from_qualifier: DateQualifierSchema.optional(),
  effective_from_phrase: z.string().nullable().optional(),
  effective_to: z.string().nullable().optional(),
});

export const UpdateRelationshipRequestSchema = z.object({
  expected_version_id: z.number().int().positive(),
  historical_status: HistoricalStatusSchema.optional(),
  effective_from: z.string().nullable().optional(),
  effective_from_qualifier: DateQualifierSchema.optional(),
  effective_from_phrase: z.string().nullable().optional(),
  effective_to: z.string().nullable().optional(),
});

export const UpdateVaultSettingsSchema = z.object({
  name: z.string().min(2).max(160).optional(),
  terminology_pack: TerminologyPackIdSchema.optional(),
  dialect_overrides: z.record(z.string()).optional(),
  display_qualifier_mode: DisplayQualifierModeSchema.optional(),
});

export const UpdateVaultMemberSchema = z.object({
  role: VaultRoleSchema,
  branch_scope: BranchScopeSchema.default('ALL'),
  branch_root_person_id: z.string().uuid().nullable().optional(),
});

export const RelativeAgeAssertionSchema = z.object({
  id: z.string().uuid().optional(),
  older_person_id: z.string().uuid(),
  younger_person_id: z.string().uuid(),
  status: AssertionStatusSchema.default('ACCEPTED'),
});
export type RelativeAgeAssertion = z.infer<typeof RelativeAgeAssertionSchema>;

export const KinshipResolveRequestSchema = z.object({
  anchor_person_id: z.string().uuid(),
  target_person_id: z.string().uuid(),
  terminology_pack: TerminologyPackIdSchema.default('hi-IN-north'),
  display_qualifier_mode: DisplayQualifierModeSchema.default('SOCIAL_TITLE'),
});

export const VoiceMemoryPresignRequestSchema = z.object({
  person_id: z.string().uuid(),
  duration_ms: z.number().int().min(1000).max(900_000),
  size_bytes: z.number().int().min(1).max(25_000_000),
  codec: z.enum(['opus_24kbps_m4a', 'opus_24kbps_webm']).default('opus_24kbps_m4a'),
  prompt_id: z.string().optional(),
  prompt_text: z.string().max(400).optional(),
  all_party_consent_attested: z.literal(true),
  consent_participants: z.array(z.string().min(1)).min(1),
  cloud_ai_opt_in: z.boolean().default(false),
  privacy_class: PrivacyClassSchema.default('FAMILY_LIVING'),
});

export const TakedownRequestInputSchema = z.object({
  claimant_name: z.string().min(2).max(200),
  claimant_contact: z.string().min(3).max(200),
  relationship_claim: z.string().max(200).optional(),
  vault_id: z.string().uuid().optional(),
  person_id: z.string().uuid().optional(),
  request_type: z.enum(['SUPPRESS_PROFILE', 'CRYPTOGRAPHIC_ERASURE', 'MINOR_MEDIA_REMOVAL']),
  notes: z.string().max(2000).optional(),
});

export const ConsentRecordInputSchema = z.object({
  purpose: z.enum([
    'VAULT_SERVICE_CONTRACT',
    'VOICE_CAPTURE_STORAGE',
    'CLOUD_AI_ASR_LLM',
    'ALL_PARTY_RECORDING',
    'MARKETING',
  ]),
  granted: z.boolean(),
  policy_version: z.string().default('2026.12.v3'),
  notice_locale: z.string().default('en'),
});

// ---------------------------------------------------------------------------
// OpenAPI 3.1 Document Generator
// ---------------------------------------------------------------------------
export function buildOpenApiSpec(serverUrl = 'http://localhost:4000') {
  return {
    openapi: '3.1.0',
    info: {
      title: 'ProudLineage Core API & Kinship Service',
      version: '3.0.0',
      description:
        'Version 3.0 Culturally Intelligent Indian and Global NRI Family Knowledge Platform API. Enforces OCC over immutable assertions, 4-domain graph invariants, RLS, DPDP/CERT-In/GDPR compliance logging, and GEDCOM 7.0 portability.',
    },
    servers: [{ url: serverUrl }],
    paths: {
      '/v1/health': { get: { summary: 'Health, DB, Redis, AI Worker & NTP clock sync check' } },
      '/v1/ready': { get: { summary: 'Readiness probe' } },
      '/v1/auth/otp/request': { post: { summary: 'Request passwordless WhatsApp/SMS/Email OTP' } },
      '/v1/auth/otp/verify': { post: { summary: 'Verify OTP and issue 15m JWT + rotating refresh' } },
      '/v1/auth/refresh': { post: { summary: 'Rotate refresh token with family replay protection' } },
      '/v1/auth/passkey/challenge': { post: { summary: 'Issue WebAuthn FIDO2 passkey registration/login challenge' } },
      '/v1/auth/passkey/verify': { post: { summary: 'Verify WebAuthn passkey credential' } },
      '/v1/auth/oauth/exchange': { post: { summary: 'Exchange Google/Apple OAuth code' } },
      '/v1/auth/2fa/setup': { post: { summary: 'Generate Steward TOTP authenticator secret' } },
      '/v1/auth/2fa/verify': { post: { summary: 'Verify Steward 2FA TOTP token' } },
      '/v1/auth/adult-verify/digilocker': { post: { summary: 'DPDP Rule 10 DigiLocker verifiable adult credential check' } },
      '/v1/kinship/calculate': { post: { summary: 'Public 60-sec SEO Kinship Calculator' } },
      '/v1/search': { get: { summary: 'Global cross-vault & public transliteration-aware search' } },
      '/v1/public/vaults': { get: { summary: 'List public historical read-only vaults' } },
      '/v1/public/vaults/{vaultId}/graph': { get: { summary: 'Fetch PUBLIC_DECEASED read-only lineage subgraph' } },
      '/v1/vaults': { get: { summary: 'List user vaults' }, post: { summary: 'Create private Family Vault' } },
      '/v1/vaults/{vaultId}': { patch: { summary: 'Update vault terminology pack, qualifier mode & overrides' } },
      '/v1/vaults/{vaultId}/members': { get: { summary: 'List vault members and branch-scoped ACLs' } },
      '/v1/vaults/{vaultId}/members/{memberId}': { patch: { summary: 'Update member RBAC role and branch scope' } },
      '/v1/vaults/{vaultId}/search': { get: { summary: 'Transliteration-aware multilingual member search' } },
      '/v1/vaults/{vaultId}/graph': { get: { summary: 'Fetch 4-domain graph subgraph & persons' } },
      '/v1/vaults/{vaultId}/persons': { post: { summary: 'Create person node (Idempotency-Key)' } },
      '/v1/vaults/{vaultId}/persons/{personId}': {
        patch: { summary: 'Update person with OCC expected_version_id -> ACCEPTED or DISPUTED' },
      },
      '/v1/vaults/{vaultId}/persons/{personId}/names': {
        post: { summary: 'Add bilingual/regional person name variant (BCP 47)' },
      },
      '/v1/vaults/{vaultId}/persons/merge': { post: { summary: 'Steward deduplication merge + tombstone' } },
      '/v1/vaults/{vaultId}/relationships': { post: { summary: 'Create domain-validated edge' } },
      '/v1/vaults/{vaultId}/relationships/{relationshipId}': {
        patch: { summary: 'Update relationship temporal bounds or historical status with OCC' },
      },
      '/v1/vaults/{vaultId}/relative-age': { post: { summary: 'Record pairwise elder relative-age assertion' } },
      '/v1/vaults/{vaultId}/kinship/resolve': { post: { summary: 'Resolve Hindi/English kinship path & title' } },
      '/v1/vaults/{vaultId}/assertions': { get: { summary: 'List assertions & DISPUTED conflict queue' } },
      '/v1/vaults/{vaultId}/assertions/{assertionId}/review': {
        post: { summary: 'Steward/Editor review of DISPUTED or VOICE_AI assertion' },
      },
      '/v1/vaults/{vaultId}/timeline': { get: { summary: 'Chronological Family Timeline + On This Decade + reminders' } },
      '/v1/vaults/{vaultId}/events': { post: { summary: 'Add Family Milestone / Life Event' } },
      '/v1/vaults/{vaultId}/memories/presign': { post: { summary: 'Presign Cloudflare R2 Opus 24kbps audio upload' } },
      '/v1/vaults/{vaultId}/memories/{memoryId}/complete': { post: { summary: 'Complete upload & enqueue AI extraction' } },
      '/v1/vaults/{vaultId}/memories/{memoryId}/revoke': { post: { summary: 'One-tap audio/transcript/assertion revocation' } },
      '/v1/vaults/{vaultId}/invites': { post: { summary: 'Create personalized WhatsApp node-claim invite' } },
      '/v1/invites/{token}': { get: { summary: 'Zero-install invite claim preview' } },
      '/v1/invites/{token}/claim': { post: { summary: 'Claim invited relative node' } },
      '/v1/vaults/{vaultId}/gedcom/import': { post: { summary: 'Staged GEDCOM 7.0/5.5.1/.gdz import' } },
      '/v1/vaults/{vaultId}/gedcom/import/{batchId}/commit': { post: { summary: 'Steward-confirmed GEDCOM commit' } },
      '/v1/vaults/{vaultId}/gedcom/export': { get: { summary: 'Export full vault as GEDCOM 7.0 .gdz GEDZIP' } },
      '/v1/vaults/{vaultId}/privacy/dsar/export': { get: { summary: 'GDPR Art. 20 / CCPA / DPDP portability export' } },
      '/v1/vaults/{vaultId}/privacy/dsar/erase/{personId}': {
        post: { summary: 'Cryptographic Erasure + Structural Tombstoning' },
      },
      '/v1/vaults/{vaultId}/successor': { post: { summary: 'DPDP Rule 14(4) Vault Successor Nomination' } },
      '/v1/vaults/{vaultId}/successor/{successorId}/transfer': {
        post: { summary: 'DPDP Rule 14(4) Execute Vault Ownership Transfer' },
      },
      '/v1/takedown': { post: { summary: 'Public Remove First, Resolve Later Takedown Portal' } },
      '/v1/takedown/{ticketId}': { patch: { summary: 'Update takedown SLA resolution state' } },
      '/v1/vaults/{vaultId}/insights': { get: { summary: 'Family ancestry insights, hometown clusters & completeness score' } },
      '/v1/vaults/{vaultId}/diagnostics': { get: { summary: 'Pro Tools tree consistency, age & duplicate diagnostics' } },
      '/v1/vaults/{vaultId}/story-prompts': { post: { summary: 'Generate zero-login weekly elder voice story prompt link' } },
      '/v1/story-prompts/{token}': { get: { summary: 'Public elder story prompt preview' } },
      '/v1/story-prompts/{token}/submit': { post: { summary: 'Zero-login elder voice/text story submission' } },
      '/v1/vaults/{vaultId}/billing/status': { get: { summary: 'Vault plan tier, person/invite/editor/AI quotas & SKU catalog' } },
      '/v1/vaults/{vaultId}/billing/checkout': { post: { summary: 'Razorpay UPI / Stripe checkout for plans, add-ons, print books & gifts' } },
      '/v1/vaults/{vaultId}/billing/redeem-gift': { post: { summary: 'Redeem gifted Household Vault voucher code' } },
      '/v1/billing/webhooks/razorpay': { post: { summary: 'Razorpay payment webhook' } },
      '/v1/billing/webhooks/stripe': { post: { summary: 'Stripe payment webhook' } },
      '/v1/vaults/{vaultId}/telemetry': { get: { summary: '7 mandatory beta behavioral telemetry metrics + K0/K1' } },
    },
  };
}

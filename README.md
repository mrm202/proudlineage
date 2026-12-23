# ProudLineage (Version 3.0)

**Build your family. Understand your relationships. Preserve your stories.**

Culturally intelligent Indian and Global NRI private family knowledge platform built from the Version 3.0 Startup Blueprint.

## Architecture
- `db/` — PostgreSQL 18 schema (`001_init_schema.sql`: 4 graph domains, `BIO_PARENTAGE` strict DAG trigger, temporal edges, append-only `assertions`, BCP 47 `person_names`, `domain_outbox`), Row-Level Security (`002_rls_policies.sql`), and multi-generational Sharma–Kapoor seed (`demo_vault.sql`).
- `packages/contracts` — Shared Zod schemas and OpenAPI 3.1 contract generator.
- `packages/kinship-engine` — Declarative Indic Kinship Rules Engine (`hi-IN-north`, `hi-IN-bihari`, `en-IN`, `mr-IN`, `gu-IN`, `ta-IN`, `pa-IN`), multi-path cycle-safe ranker, 6 edge cases (twins, unknown DOB relative-age prompts, adoption/step qualifiers, half-siblings, dialect overrides, <15ms Ego pivot), and 60-second Public Web Calculator.
- `packages/gedcom` — Strict GEDCOM 7.0 & 5.5.1 bidirectional parser, normalizer, and `.gdz` GEDZIP exporter.
- `services/api` — TypeScript + Fastify Core API & Vault Service with PostgreSQL RLS transactions, OCC (`expected_version_id` → automatic `DISPUTED` assertions), Cloudflare R2 presigned uploads, Razorpay ₹1,999 UPI / Stripe $89 checkout, Takedown Portal, DSAR Cryptographic Erasure + Structural Tombstoning, and transactional outbox worker.
- `services/ai-worker` — Python FastAPI service with Sarvam `saaras:v4` (50-keyterm prompting) + Deepgram `nova-3` (mandatory training opt-out) ASR adapter, `sarvam-105b` verbatim-span extraction, AI4Bharat IndicXlit transliteration, Splink 4 + DuckDB probabilistic linkage, and 200-clip golden evaluation harness.
- `apps/web` — Next.js 15 App Router web app (Public Kinship Calculator, Programmatic SEO pages, 7-minute Onboarding, Family Graph + Ego Pivot, Family Timeline, Voice Studio + Elder Mode, Assertions Queue, Zero-Install Invite Claim Preview, Takedown Portal).
- `apps/mobile` — Expo / React Native app with `@shopify/react-native-skia` GPU tree canvas, client-side Quadtree viewport culling, semantic LOD zoom, WCAG AA+ Elder Mode (56dp touch targets, Opus 24kbps M4A capture), and `expo-sqlite` + TanStack Query offline OCC sync.

## Setup (Strict External Services)
1. Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `R2_*`, `SARVAM_API_KEY`, `DEEPGRAM_API_KEY`, `WHATSAPP_*`, `RAZORPAY_*`, and `STRIPE_*`.
2. Run PostgreSQL migrations and seed:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
3. Start services:
   ```bash
   npm run dev:api
   npm run dev:web
   npm run dev:mobile
   ```
   And for the Python AI Worker:
   ```bash
   cd services/ai-worker
   pip install -r requirements.txt
   uvicorn app.main:app --port 8001
   ```

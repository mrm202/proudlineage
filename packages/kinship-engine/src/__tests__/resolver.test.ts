import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePublicLineageChain,
  resolveKinship,
  type KinshipGraphInput,
} from '../resolver.js';

describe('Configurable Indic Kinship Engine (Version 3.0)', () => {
  const baseGraph: KinshipGraphInput = {
    persons: [
      { id: 'dada', gender: 'M', birth_date: '1932-08-15', display_name: 'Dada' },
      { id: 'dadi', gender: 'F', birth_date: null, display_name: 'Dadi' },
      { id: 'nana', gender: 'M', birth_date: '1934-01-01', display_name: 'Nana' },
      { id: 'nani', gender: 'F', birth_date: '1939-05-12', display_name: 'Nani' },
      { id: 'ramesh', gender: 'M', birth_date: '1962-04-10', birth_order_ordinal: 1, display_name: 'Ramesh' }, // Twin 1
      { id: 'rajesh', gender: 'M', birth_date: '1962-04-10', birth_order_ordinal: 2, display_name: 'Rajesh' }, // Twin 2 (Father)
      { id: 'vikram', gender: 'M', birth_date: null, display_name: 'Vikram' }, // Unknown DOB
      { id: 'sunita', gender: 'F', birth_date: '1965-09-21', display_name: 'Sunita' },
      { id: 'kavita', gender: 'F', birth_date: '1966-11-02', display_name: 'Kavita' }, // Mother
      { id: 'aarav', gender: 'M', birth_date: '1994-06-14', display_name: 'Aarav' },
      { id: 'kabir', gender: 'M', birth_date: '1991-12-09', display_name: 'Kabir' },
      { id: 'half_sib', gender: 'F', birth_date: '2001-01-01', display_name: 'Riya' },
    ],
    relationships: [
      { id: 'r1', graph_domain: 'BIO_PARENTAGE', rel_type: 'BIO_PARENT_OF', from_person_id: 'dada', to_person_id: 'ramesh', historical_status: 'ACTIVE' },
      { id: 'r2', graph_domain: 'BIO_PARENTAGE', rel_type: 'BIO_PARENT_OF', from_person_id: 'dada', to_person_id: 'rajesh', historical_status: 'ACTIVE' },
      { id: 'r3', graph_domain: 'BIO_PARENTAGE', rel_type: 'BIO_PARENT_OF', from_person_id: 'dada', to_person_id: 'vikram', historical_status: 'ACTIVE' },
      { id: 'r4', graph_domain: 'BIO_PARENTAGE', rel_type: 'BIO_PARENT_OF', from_person_id: 'nana', to_person_id: 'sunita', historical_status: 'ACTIVE' },
      { id: 'r5', graph_domain: 'BIO_PARENTAGE', rel_type: 'BIO_PARENT_OF', from_person_id: 'nana', to_person_id: 'kavita', historical_status: 'ACTIVE' },
      { id: 'r6', graph_domain: 'BIO_PARENTAGE', rel_type: 'BIO_PARENT_OF', from_person_id: 'rajesh', to_person_id: 'aarav', historical_status: 'ACTIVE' },
      { id: 'r7', graph_domain: 'BIO_PARENTAGE', rel_type: 'BIO_PARENT_OF', from_person_id: 'kavita', to_person_id: 'aarav', historical_status: 'ACTIVE' },
      { id: 'r8', graph_domain: 'BIO_PARENTAGE', rel_type: 'BIO_PARENT_OF', from_person_id: 'rajesh', to_person_id: 'half_sib', historical_status: 'ACTIVE' },
      { id: 'r9', graph_domain: 'LEGAL_SOCIAL', rel_type: 'ADOPTIVE_PARENT_OF', from_person_id: 'ramesh', to_person_id: 'kabir', historical_status: 'ACTIVE' },
      { id: 'r10', graph_domain: 'PARTNERSHIP', rel_type: 'SPOUSE_OF', from_person_id: 'ramesh', to_person_id: 'sunita', historical_status: 'ACTIVE' },
      { id: 'r11', graph_domain: 'PARTNERSHIP', rel_type: 'SPOUSE_OF', from_person_id: 'kavita', to_person_id: 'rajesh', historical_status: 'ACTIVE' },
    ],
    relativeAges: [
      { older_person_id: 'rajesh', younger_person_id: 'vikram' },
      { older_person_id: 'ramesh', younger_person_id: 'vikram' },
    ],
  };

  it('resolves Twin birth_order_ordinal for Tau vs Father', () => {
    const res = resolveKinship(baseGraph, 'aarav', 'ramesh');
    assert.equal(res.primary.ruleKey, 'PATERNAL_ELDER_UNCLE');
    assert.equal(res.primary.titleLatin, 'Tau');
  });

  it('resolves unknown birth date via pairwise relative_age_assertions for Chacha', () => {
    const res = resolveKinship(baseGraph, 'aarav', 'vikram');
    assert.equal(res.primary.ruleKey, 'PATERNAL_YOUNGER_UNCLE');
    assert.equal(res.primary.titleLatin, 'Chacha');
  });

  it('handles double-in-law cycles cleanly and surfaces both Tai and Mausi', () => {
    const res = resolveKinship(baseGraph, 'aarav', 'sunita');
    const keys = [res.primary.ruleKey, ...res.alternates.map((a) => a.ruleKey)];
    assert.ok(keys.includes('PATERNAL_ELDER_AUNT_WIFE')); // Tai
    assert.ok(keys.includes('MATERNAL_AUNT')); // Mausi
  });

  it('distinguishes paternal half-sibling', () => {
    const res = resolveKinship(baseGraph, 'aarav', 'half_sib');
    assert.equal(res.primary.qualifierBadge, 'PATERNAL_HALF');
    assert.equal(res.primary.ruleKey, 'YOUNGER_SISTER');
  });

  it('distinguishes adoptive parent vs social title mode', () => {
    const social = resolveKinship(baseGraph, 'kabir', 'ramesh', { displayQualifierMode: 'SOCIAL_TITLE' });
    assert.equal(social.primary.titleLatin, 'Pita / Papa');

    const dist = resolveKinship(baseGraph, 'kabir', 'ramesh', { displayQualifierMode: 'DISTINGUISH_QUALIFIER' });
    assert.equal(dist.primary.qualifierBadge, 'ADOPTIVE');
    assert.ok(dist.primary.titleLatin.startsWith('Adoptive'));
  });

  it('pivots Ego dynamically to Sunita and resolves Jeth/Devar across double-in-law cycle', () => {
    const resRajesh = resolveKinship(baseGraph, 'sunita', 'rajesh');
    const rajeshKeys = [resRajesh.primary.ruleKey, ...resRajesh.alternates.map((a) => a.ruleKey)];
    assert.ok(rajeshKeys.includes('SISTER_HUSBAND')); // Jija via Kavita
    assert.ok(rajeshKeys.includes('HUSBAND_YOUNGER_BROTHER')); // Devar via Ramesh

    const resVikram = resolveKinship(baseGraph, 'sunita', 'vikram');
    assert.equal(resVikram.primary.ruleKey, 'HUSBAND_YOUNGER_BROTHER');
    assert.equal(resVikram.primary.titleLatin, 'Devar');
  });

  it('prompts gracefully when twin birth_order_ordinal is missing', () => {
    const graphMissingOrdinal: KinshipGraphInput = {
      ...baseGraph,
      persons: baseGraph.persons.map((p) =>
        p.id === 'ramesh' || p.id === 'rajesh' ? { ...p, birth_order_ordinal: null } : p,
      ),
    };
    const res = resolveKinship(graphMissingOrdinal, 'aarav', 'ramesh');
    assert.equal(res.primary.ruleKey, 'PATERNAL_UNCLE_UNKNOWN_AGE');
    assert.equal(res.primary.prompt?.promptType, 'TWIN_BIRTH_ORDER_NEEDED');
  });

  it('calculates public web SEO kinship chain for father -> elder brother -> wife', () => {
    const res = calculatePublicLineageChain(['FATHER', 'ELDER_BROTHER', 'WIFE'], 'hi-IN-north');
    assert.equal(res.primary.ruleKey, 'PATERNAL_ELDER_AUNT_WIFE');
    assert.equal(res.primary.titleLatin, 'Tai');
    assert.equal(res.primary.alternateLatin, 'Badi Maa');
  });
});

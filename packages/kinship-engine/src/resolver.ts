import type {
  DisplayQualifierMode,
  Gender,
  GraphDomain,
  HistoricalStatus,
  RelationshipType,
  TerminologyPackId,
} from '@proudlineage/contracts';
import { TERMINOLOGY_PACKS, type KinshipRuleEntry } from './packs.js';

export interface KinshipPersonNode {
  id: string;
  gender: Gender;
  birth_date?: string | null;
  birth_order_ordinal?: number | null;
  display_name?: string;
}

export interface KinshipEdge {
  id: string;
  graph_domain: GraphDomain;
  rel_type: RelationshipType;
  from_person_id: string;
  to_person_id: string;
  historical_status: HistoricalStatus;
}

export interface RelativeAgeFact {
  older_person_id: string;
  younger_person_id: string;
}

export interface KinshipGraphInput {
  persons: KinshipPersonNode[];
  relationships: KinshipEdge[];
  relativeAges?: RelativeAgeFact[];
}

export interface PathToken {
  step: 'UP_PARENT' | 'DOWN_CHILD' | 'SPOUSE' | 'SIBLING';
  fromPersonId: string;
  toPersonId: string;
  targetGender: Gender;
  graphDomain: GraphDomain;
  relType: RelationshipType;
  halfSiblingType?: 'FULL' | 'PATERNAL_HALF' | 'MATERNAL_HALF';
  lineageQualifier?: 'ADOPTIVE' | 'STEP' | 'FOSTER' | 'GUARDIAN';
  relativeSeniority?: 'OLDER' | 'YOUNGER' | 'UNKNOWN';
  isTwinUnordered?: boolean;
}

export interface KinshipPrompt {
  promptType: 'RELATIVE_AGE_NEEDED' | 'TWIN_BIRTH_ORDER_NEEDED';
  question: string;
  personAId: string;
  personBId: string;
}

export interface ResolvedKinshipPath {
  ruleKey: string;
  titleLatin: string;
  alternateLatin?: string;
  titleNative: string;
  titleEnglish: string;
  explanation: string;
  qualifierBadge?: 'ADOPTIVE' | 'STEP' | 'PATERNAL_HALF' | 'MATERNAL_HALF' | 'FOSTER';
  tokens: PathToken[];
  score: number;
  prompt?: KinshipPrompt;
}

export interface KinshipResolutionResult {
  anchorPersonId: string;
  targetPersonId: string;
  terminologyPack: TerminologyPackId;
  primary: ResolvedKinshipPath;
  alternates: ResolvedKinshipPath[];
  computedInMs: number;
}

type StepKind = 'UP_PARENT' | 'DOWN_CHILD' | 'SPOUSE';

interface GraphAdj {
  to: string;
  step: StepKind;
  edge: KinshipEdge;
}

function getDisplayName(person?: KinshipPersonNode): string {
  return person?.display_name ?? 'Relative';
}

function compareSeniority(
  personA: KinshipPersonNode,
  personB: KinshipPersonNode,
  relativeAges: RelativeAgeFact[],
): { seniority: 'OLDER' | 'YOUNGER' | 'UNKNOWN'; isTwinUnordered: boolean } {
  // Edge Case 1: Twins / Same Birth Date -> evaluate birth_order_ordinal prior to birth_date
  const sameDate = Boolean(personA.birth_date && personB.birth_date && personA.birth_date === personB.birth_date);
  if (personA.birth_order_ordinal != null && personB.birth_order_ordinal != null) {
    if (personA.birth_order_ordinal < personB.birth_order_ordinal) return { seniority: 'OLDER', isTwinUnordered: false };
    if (personA.birth_order_ordinal > personB.birth_order_ordinal) return { seniority: 'YOUNGER', isTwinUnordered: false };
  }
  if (sameDate) {
    return { seniority: 'UNKNOWN', isTwinUnordered: true };
  }

  // Edge Case 2: Pairwise relative_age_assertions independent of calendar DOB
  const explicitOlder = relativeAges.some(
    (r) => r.older_person_id === personA.id && r.younger_person_id === personB.id,
  );
  if (explicitOlder) return { seniority: 'OLDER', isTwinUnordered: false };
  const explicitYounger = relativeAges.some(
    (r) => r.older_person_id === personB.id && r.younger_person_id === personA.id,
  );
  if (explicitYounger) return { seniority: 'YOUNGER', isTwinUnordered: false };

  // Fallback to birth_date comparison when both exist
  if (personA.birth_date && personB.birth_date) {
    if (personA.birth_date < personB.birth_date) return { seniority: 'OLDER', isTwinUnordered: false };
    if (personA.birth_date > personB.birth_date) return { seniority: 'YOUNGER', isTwinUnordered: false };
  }

  return { seniority: 'UNKNOWN', isTwinUnordered: false };
}

function getSharedParentCounts(
  personAId: string,
  personBId: string,
  relationships: KinshipEdge[],
  personMap: Map<string, KinshipPersonNode>,
): { sharedCount: number; sharedGenders: Gender[] } {
  const parentsOfA = new Set(
    relationships
      .filter(
        (e) =>
          e.historical_status === 'ACTIVE' &&
          (e.graph_domain === 'BIO_PARENTAGE' || e.graph_domain === 'LEGAL_SOCIAL') &&
          e.to_person_id === personAId,
      )
      .map((e) => e.from_person_id),
  );
  const parentsOfB = new Set(
    relationships
      .filter(
        (e) =>
          e.historical_status === 'ACTIVE' &&
          (e.graph_domain === 'BIO_PARENTAGE' || e.graph_domain === 'LEGAL_SOCIAL') &&
          e.to_person_id === personBId,
      )
      .map((e) => e.from_person_id),
  );

  const shared: string[] = [];
  for (const p of parentsOfA) {
    if (parentsOfB.has(p)) shared.push(p);
  }
  return {
    sharedCount: shared.length,
    sharedGenders: shared.map((pid) => personMap.get(pid)?.gender ?? 'U'),
  };
}

function qualifierFromRelType(relType: RelationshipType): PathToken['lineageQualifier'] | undefined {
  if (relType === 'ADOPTIVE_PARENT_OF') return 'ADOPTIVE';
  if (relType === 'STEP_PARENT_OF') return 'STEP';
  if (relType === 'FOSTER_PARENT_OF') return 'FOSTER';
  if (relType === 'GUARDIAN_OF') return 'GUARDIAN';
  return undefined;
}

function buildAdjacency(
  relationships: KinshipEdge[],
  includeLegalSocial: boolean,
): Map<string, GraphAdj[]> {
  const adj = new Map<string, GraphAdj[]>();
  const push = (from: string, item: GraphAdj) => {
    const list = adj.get(from) ?? [];
    list.push(item);
    adj.set(from, list);
  };

  for (const edge of relationships) {
    if (edge.historical_status === 'DISPUTED' || edge.historical_status === 'SUPERSEDED') continue;
    if (edge.graph_domain === 'BIO_PARENTAGE' || (includeLegalSocial && edge.graph_domain === 'LEGAL_SOCIAL')) {
      // from = parent, to = child
      push(edge.to_person_id, { to: edge.from_person_id, step: 'UP_PARENT', edge });
      push(edge.from_person_id, { to: edge.to_person_id, step: 'DOWN_CHILD', edge });
    } else if (edge.graph_domain === 'PARTNERSHIP') {
      push(edge.from_person_id, { to: edge.to_person_id, step: 'SPOUSE', edge });
      push(edge.to_person_id, { to: edge.from_person_id, step: 'SPOUSE', edge });
    }
  }
  return adj;
}

function resolveRuleEntry(
  ruleKey: string,
  packId: TerminologyPackId,
  overrides: Record<string, string>,
): KinshipRuleEntry {
  const pack = TERMINOLOGY_PACKS[packId] ?? TERMINOLOGY_PACKS['hi-IN-north'];
  const base = pack.rules[ruleKey];
  const customTitle = overrides[ruleKey];
  if (base) {
    return customTitle ? { ...base, titleLatin: customTitle } : base;
  }
  return {
    key: ruleKey,
    titleLatin: customTitle ?? ruleKey.replaceAll('_', ' '),
    titleNative: customTitle ?? ruleKey.replaceAll('_', ' '),
    titleEnglish: ruleKey.replaceAll('_', ' '),
    explanation: 'Extended kinship connection',
  };
}

function classifyCanonicalPath(
  tokens: PathToken[],
  personMap: Map<string, KinshipPersonNode>,
  relationships: KinshipEdge[],
  relativeAges: RelativeAgeFact[],
  packId: TerminologyPackId,
  overrides: Record<string, string>,
  displayQualifierMode: DisplayQualifierMode,
): ResolvedKinshipPath {
  const steps = tokens.map((t) => t.step);
  const last = tokens[tokens.length - 1];
  const targetGender = last?.targetGender ?? 'U';
  let ruleKey = 'EXTENDED_RELATIVE';
  let prompt: KinshipPrompt | undefined;
  let qualifierBadge: ResolvedKinshipPath['qualifierBadge'];
  let extraExplanation = '';

  // Detect adoptive / step qualifier anywhere on path
  const firstLegal = tokens.find((t) => t.lineageQualifier === 'ADOPTIVE' || t.lineageQualifier === 'STEP');
  if (firstLegal?.lineageQualifier === 'ADOPTIVE') qualifierBadge = 'ADOPTIVE';
  else if (firstLegal?.lineageQualifier === 'STEP') qualifierBadge = 'STEP';

  const sig = steps.join('>');

  if (tokens.length === 0) {
    ruleKey = 'SELF';
  } else if (sig === 'UP_PARENT') {
    ruleKey = targetGender === 'F' ? 'MOTHER' : 'FATHER';
  } else if (sig === 'DOWN_CHILD') {
    ruleKey = targetGender === 'F' ? 'DAUGHTER' : 'SON';
  } else if (sig === 'SPOUSE') {
    ruleKey = targetGender === 'M' ? 'HUSBAND' : targetGender === 'F' ? 'WIFE' : 'PARTNER';
  } else if (sig === 'UP_PARENT>UP_PARENT') {
    const parentGender = tokens[0].targetGender;
    if (parentGender === 'F') {
      ruleKey = targetGender === 'F' ? 'MATERNAL_GRANDMOTHER' : 'MATERNAL_GRANDFATHER';
    } else {
      ruleKey = targetGender === 'F' ? 'PATERNAL_GRANDMOTHER' : 'PATERNAL_GRANDFATHER';
    }
  } else if (sig === 'DOWN_CHILD>DOWN_CHILD') {
    const childGender = tokens[0].targetGender;
    if (childGender === 'F') {
      ruleKey = targetGender === 'F' ? 'DAUGHTER_DAUGHTER' : 'DAUGHTER_SON';
    } else {
      ruleKey = targetGender === 'F' ? 'SON_DAUGHTER' : 'SON_SON';
    }
  } else if (sig === 'UP_PARENT>DOWN_CHILD') {
    // Sibling (Full vs Half + Elder vs Younger)
    const egoNode = personMap.get(tokens[0].fromPersonId);
    const sibNode = personMap.get(tokens[1].toPersonId);
    if (egoNode && sibNode) {
      const shared = getSharedParentCounts(egoNode.id, sibNode.id, relationships, personMap);
      if (shared.sharedCount === 1) {
        const parentG = shared.sharedGenders[0];
        qualifierBadge = parentG === 'F' ? 'MATERNAL_HALF' : 'PATERNAL_HALF';
        extraExplanation = parentG === 'F' ? " (via mother's side)" : " (via father's side)";
      }
      const sen = compareSeniority(sibNode, egoNode, relativeAges);
      if (sen.seniority === 'OLDER') ruleKey = targetGender === 'F' ? 'ELDER_SISTER' : 'ELDER_BROTHER';
      else if (sen.seniority === 'YOUNGER') ruleKey = targetGender === 'F' ? 'YOUNGER_SISTER' : 'YOUNGER_BROTHER';
      else {
        ruleKey = targetGender === 'F' ? 'SISTER_UNKNOWN_AGE' : 'BROTHER_UNKNOWN_AGE';
        prompt = {
          promptType: sen.isTwinUnordered ? 'TWIN_BIRTH_ORDER_NEEDED' : 'RELATIVE_AGE_NEEDED',
          question: sen.isTwinUnordered
            ? `Which twin was born first between ${getDisplayName(sibNode)} and ${getDisplayName(egoNode)}?`
            : `Is ${getDisplayName(sibNode)} older or younger than ${getDisplayName(egoNode)}?`,
          personAId: sibNode.id,
          personBId: egoNode.id,
        };
      }
    }
  } else if (sig === 'UP_PARENT>UP_PARENT>DOWN_CHILD') {
    // Aunt / Uncle (Tau/Chacha/Bua/Mama/Mausi)
    const parentNode = personMap.get(tokens[0].toPersonId);
    const parentGender = tokens[0].targetGender;
    const uncleAuntNode = personMap.get(tokens[2].toPersonId);
    if (parentGender === 'F') {
      ruleKey = targetGender === 'F' ? 'MATERNAL_AUNT' : 'MATERNAL_UNCLE';
    } else {
      if (targetGender === 'F') {
        ruleKey = 'PATERNAL_AUNT';
      } else if (parentNode && uncleAuntNode) {
        const sen = compareSeniority(uncleAuntNode, parentNode, relativeAges);
        if (sen.seniority === 'OLDER') ruleKey = 'PATERNAL_ELDER_UNCLE';
        else if (sen.seniority === 'YOUNGER') ruleKey = 'PATERNAL_YOUNGER_UNCLE';
        else {
          ruleKey = 'PATERNAL_UNCLE_UNKNOWN_AGE';
          prompt = {
            promptType: sen.isTwinUnordered ? 'TWIN_BIRTH_ORDER_NEEDED' : 'RELATIVE_AGE_NEEDED',
            question: sen.isTwinUnordered
              ? `Which twin was born first: ${getDisplayName(uncleAuntNode)} or ${getDisplayName(parentNode)}?`
              : `Is ${getDisplayName(uncleAuntNode)} older or younger than ${getDisplayName(parentNode)}?`,
            personAId: uncleAuntNode.id,
            personBId: parentNode.id,
          };
        }
      }
    }
  } else if (sig === 'UP_PARENT>UP_PARENT>DOWN_CHILD>SPOUSE') {
    // Aunt/Uncle Spouse (Tai/Chachi/Fufa/Mami/Mausa)
    const parentNode = personMap.get(tokens[0].toPersonId);
    const parentGender = tokens[0].targetGender;
    const bloodSibNode = personMap.get(tokens[2].toPersonId);
    const bloodSibGender = tokens[2].targetGender;
    if (parentGender === 'F') {
      ruleKey = bloodSibGender === 'M' ? 'MATERNAL_UNCLE_WIFE' : 'MATERNAL_AUNT_HUSBAND';
    } else if (bloodSibGender === 'F') {
      ruleKey = 'PATERNAL_AUNT_HUSBAND';
    } else if (parentNode && bloodSibNode) {
      const sen = compareSeniority(bloodSibNode, parentNode, relativeAges);
      if (sen.seniority === 'OLDER') ruleKey = 'PATERNAL_ELDER_AUNT_WIFE';
      else if (sen.seniority === 'YOUNGER') ruleKey = 'PATERNAL_YOUNGER_AUNT_WIFE';
      else {
        ruleKey = 'PATERNAL_UNCLE_WIFE_UNKNOWN_AGE';
        prompt = {
          promptType: sen.isTwinUnordered ? 'TWIN_BIRTH_ORDER_NEEDED' : 'RELATIVE_AGE_NEEDED',
          question: sen.isTwinUnordered
            ? `Which twin was born first: ${getDisplayName(bloodSibNode)} or ${getDisplayName(parentNode)}?`
            : `Is ${getDisplayName(bloodSibNode)} older or younger than ${getDisplayName(parentNode)}?`,
          personAId: bloodSibNode.id,
          personBId: parentNode.id,
        };
      }
    }
  } else if (sig === 'UP_PARENT>UP_PARENT>DOWN_CHILD>DOWN_CHILD') {
    // Cousins (Chachera/Tahera/Fufera/Mamera/Mausera)
    const parentGender = tokens[0].targetGender;
    const sibGender = tokens[2].targetGender;
    if (parentGender === 'F') {
      if (sibGender === 'M') ruleKey = targetGender === 'F' ? 'MATERNAL_UNCLE_COUSIN_SISTER' : 'MATERNAL_UNCLE_COUSIN_BROTHER';
      else ruleKey = targetGender === 'F' ? 'MATERNAL_AUNT_COUSIN_SISTER' : 'MATERNAL_AUNT_COUSIN_BROTHER';
    } else {
      if (sibGender === 'F') ruleKey = targetGender === 'F' ? 'PATERNAL_AUNT_COUSIN_SISTER' : 'PATERNAL_AUNT_COUSIN_BROTHER';
      else ruleKey = targetGender === 'F' ? 'PATERNAL_COUSIN_SISTER' : 'PATERNAL_COUSIN_BROTHER';
    }
  } else if (sig === 'UP_PARENT>DOWN_CHILD>DOWN_CHILD') {
    const sibGender = tokens[1].targetGender;
    if (sibGender === 'F') ruleKey = targetGender === 'F' ? 'SISTER_DAUGHTER' : 'SISTER_SON';
    else ruleKey = targetGender === 'F' ? 'BROTHER_DAUGHTER' : 'BROTHER_SON';
  } else if (sig === 'UP_PARENT>DOWN_CHILD>SPOUSE') {
    const egoNode = personMap.get(tokens[0].fromPersonId);
    const sibNode = personMap.get(tokens[1].toPersonId);
    if (tokens[1].targetGender === 'F') {
      ruleKey = 'SISTER_HUSBAND';
    } else if (egoNode && sibNode) {
      const sen = compareSeniority(sibNode, egoNode, relativeAges);
      ruleKey = sen.seniority === 'YOUNGER' ? 'YOUNGER_BROTHER_WIFE' : 'ELDER_BROTHER_WIFE';
    }
  } else if (sig === 'SPOUSE>UP_PARENT') {
    ruleKey = targetGender === 'F' ? 'SPOUSE_MOTHER' : 'SPOUSE_FATHER';
  } else if (sig === 'SPOUSE>UP_PARENT>DOWN_CHILD') {
    const spouseNode = personMap.get(tokens[0].toPersonId);
    const sibNode = personMap.get(tokens[2].toPersonId);
    if (spouseNode?.gender === 'M') {
      if (targetGender === 'F') ruleKey = 'HUSBAND_SISTER';
      else if (sibNode) {
        const sen = compareSeniority(sibNode, spouseNode, relativeAges);
        ruleKey =
          sen.seniority === 'OLDER'
            ? 'HUSBAND_ELDER_BROTHER'
            : sen.seniority === 'YOUNGER'
              ? 'HUSBAND_YOUNGER_BROTHER'
              : 'HUSBAND_BROTHER_UNKNOWN_AGE';
      }
    } else {
      ruleKey = targetGender === 'F' ? 'WIFE_SISTER' : 'WIFE_BROTHER';
    }
  } else if (sig === 'SPOUSE>UP_PARENT>DOWN_CHILD>SPOUSE') {
    const spouseNode = personMap.get(tokens[0].toPersonId);
    const bloodSib = personMap.get(tokens[2].toPersonId);
    if (spouseNode?.gender === 'M' && bloodSib?.gender === 'M') {
      const sen = compareSeniority(bloodSib, spouseNode, relativeAges);
      ruleKey = sen.seniority === 'OLDER' ? 'HUSBAND_ELDER_BROTHER_WIFE' : 'HUSBAND_YOUNGER_BROTHER_WIFE';
    }
  } else if (sig === 'DOWN_CHILD>SPOUSE') {
    ruleKey = targetGender === 'F' ? 'SON_WIFE' : 'DAUGHTER_HUSBAND';
  }

  const rule = resolveRuleEntry(ruleKey, packId, overrides);
  let titleLatin = rule.titleLatin;
  if (displayQualifierMode === 'DISTINGUISH_QUALIFIER' && qualifierBadge) {
    const prefix = qualifierBadge === 'ADOPTIVE' ? 'Adoptive ' : qualifierBadge === 'STEP' ? 'Step-' : '';
    if (prefix) titleLatin = `${prefix}${titleLatin}`;
  }

  // Score prioritizes direct biological/household paths & lower hop count
  const legalPenalty = tokens.filter((t) => t.graphDomain === 'LEGAL_SOCIAL').length * 0.25;
  const spouseCount = tokens.filter((t) => t.step === 'SPOUSE').length;
  const score = tokens.length + legalPenalty + spouseCount * 0.15;

  return {
    ruleKey,
    titleLatin,
    alternateLatin: rule.alternateLatin,
    titleNative: rule.titleNative,
    titleEnglish: rule.titleEnglish,
    explanation: `${rule.explanation}${extraExplanation}`,
    qualifierBadge,
    tokens,
    score,
    prompt,
  };
}

export interface ResolveKinshipOptions {
  terminologyPack?: TerminologyPackId;
  dialectOverrides?: Record<string, string>;
  displayQualifierMode?: DisplayQualifierMode;
  includeLegalSocial?: boolean;
  maxDepth?: number;
}

/**
 * Deterministic BFS multi-path kinship resolver.
 * Handles marital cycles (double-in-law, remarriage) via per-path visited set,
 * supports dynamic Ego pivoting (<15ms), and resolves all 6 Indic edge cases.
 */
export function resolveKinship(
  graph: KinshipGraphInput,
  anchorPersonId: string,
  targetPersonId: string,
  options: ResolveKinshipOptions = {},
): KinshipResolutionResult {
  const start = performance.now();
  const packId = options.terminologyPack ?? 'hi-IN-north';
  const overrides = options.dialectOverrides ?? {};
  const displayMode = options.displayQualifierMode ?? 'SOCIAL_TITLE';
  const includeLegalSocial = options.includeLegalSocial ?? true;
  const maxDepth = options.maxDepth ?? 5;
  const relativeAges = graph.relativeAges ?? [];

  const personMap = new Map(graph.persons.map((p) => [p.id, p]));

  if (anchorPersonId === targetPersonId) {
    const selfResolved = classifyCanonicalPath([], personMap, graph.relationships, relativeAges, packId, overrides, displayMode);
    return {
      anchorPersonId,
      targetPersonId,
      terminologyPack: packId,
      primary: selfResolved,
      alternates: [],
      computedInMs: Number((performance.now() - start).toFixed(3)),
    };
  }

  const adj = buildAdjacency(graph.relationships, includeLegalSocial);

  interface QueueItem {
    nodeId: string;
    tokens: PathToken[];
    visited: Set<string>;
  }

  const queue: QueueItem[] = [{ nodeId: anchorPersonId, tokens: [], visited: new Set([anchorPersonId]) }];
  const foundPaths: PathToken[][] = [];
  let shortestLen = Infinity;

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.tokens.length >= maxDepth) continue;
    if (curr.tokens.length > shortestLen + 1) break;

    const neighbors = adj.get(curr.nodeId) ?? [];
    for (const next of neighbors) {
      if (curr.visited.has(next.to)) continue;
      // Avoid nonsensical immediate child -> parent backtracks on the same parent-child chain
      const prevToken = curr.tokens[curr.tokens.length - 1];
      if (prevToken?.step === 'DOWN_CHILD' && next.step === 'UP_PARENT') continue;

      const targetNode = personMap.get(next.to);
      const token: PathToken = {
        step: next.step,
        fromPersonId: curr.nodeId,
        toPersonId: next.to,
        targetGender: targetNode?.gender ?? 'U',
        graphDomain: next.edge.graph_domain,
        relType: next.edge.rel_type,
        lineageQualifier: qualifierFromRelType(next.edge.rel_type),
      };
      const newTokens = [...curr.tokens, token];

      if (next.to === targetPersonId) {
        foundPaths.push(newTokens);
        if (newTokens.length < shortestLen) shortestLen = newTokens.length;
        continue;
      }

      const nextVisited = new Set(curr.visited);
      nextVisited.add(next.to);
      queue.push({ nodeId: next.to, tokens: newTokens, visited: nextVisited });
    }
  }

  const resolved = foundPaths.map((tokens) =>
    classifyCanonicalPath(tokens, personMap, graph.relationships, relativeAges, packId, overrides, displayMode),
  );

  // Deduplicate by ruleKey keeping best-scored path
  resolved.sort((a, b) => a.score - b.score);
  const seenKeys = new Set<string>();
  const uniqueResolved: ResolvedKinshipPath[] = [];
  for (const r of resolved) {
    const dedupKey = `${r.ruleKey}:${r.qualifierBadge ?? ''}`;
    if (!seenKeys.has(dedupKey)) {
      seenKeys.add(dedupKey);
      uniqueResolved.push(r);
    }
  }

  const primary =
    uniqueResolved[0] ?? {
      ruleKey: 'CONNECTED_RELATIVE',
      titleLatin: 'Parivar Sadasya (Extended Relative)',
      titleNative: 'परिवार सदस्य',
      titleEnglish: 'Extended Family Member',
      explanation: 'Connected in your family vault beyond direct 5-hop rules.',
      tokens: [],
      score: 99,
    };

  return {
    anchorPersonId,
    targetPersonId,
    terminologyPack: packId,
    primary,
    alternates: uniqueResolved.slice(1, 4),
    computedInMs: Number((performance.now() - start).toFixed(3)),
  };
}

/**
 * Computes relationship badges for every person in the vault from the active Ego's perspective.
 */
export function resolveAllFromAnchor(
  graph: KinshipGraphInput,
  anchorPersonId: string,
  options: ResolveKinshipOptions = {},
): Record<string, KinshipResolutionResult> {
  const out: Record<string, KinshipResolutionResult> = {};
  for (const person of graph.persons) {
    out[person.id] = resolveKinship(graph, anchorPersonId, person.id, options);
  }
  return out;
}

/**
 * 60-Second Public Web Wedge Calculator helper:
 * Evaluates a declarative step chain (e.g., ['FATHER', 'ELDER_BROTHER', 'WIFE'])
 * by synthesizing a minimal graph and running the exact production Kinship Engine.
 */
export type PublicCalculatorStep =
  | 'FATHER'
  | 'MOTHER'
  | 'ELDER_BROTHER'
  | 'YOUNGER_BROTHER'
  | 'SISTER'
  | 'SON'
  | 'DAUGHTER'
  | 'WIFE'
  | 'HUSBAND';

export function calculatePublicLineageChain(
  steps: PublicCalculatorStep[],
  packId: TerminologyPackId = 'hi-IN-north',
  dialectOverrides: Record<string, string> = {},
): KinshipResolutionResult {
  const egoId = '00000000-0000-4000-8000-000000000001';
  const persons: KinshipPersonNode[] = [
    { id: egoId, gender: 'M', birth_date: '1995-01-01', display_name: 'You' },
  ];
  const relationships: KinshipEdge[] = [];
  const relativeAges: RelativeAgeFact[] = [];
  let cursorId = egoId;
  let seq = 2;

  const nextId = () => `00000000-0000-4000-8000-${String(seq++).padStart(12, '0')}`;

  for (const step of steps) {
    if (step === 'FATHER' || step === 'MOTHER') {
      const parentId = nextId();
      persons.push({
        id: parentId,
        gender: step === 'FATHER' ? 'M' : 'F',
        birth_date: '1965-01-01',
        display_name: step === 'FATHER' ? 'Father' : 'Mother',
      });
      relationships.push({
        id: nextId(),
        graph_domain: 'BIO_PARENTAGE',
        rel_type: 'BIO_PARENT_OF',
        from_person_id: parentId,
        to_person_id: cursorId,
        historical_status: 'ACTIVE',
      });
      cursorId = parentId;
    } else if (step === 'ELDER_BROTHER' || step === 'YOUNGER_BROTHER' || step === 'SISTER') {
      // Connect via shared parent (create synthetic parent if cursor has none)
      let sharedParent = relationships.find(
        (r) => r.graph_domain === 'BIO_PARENTAGE' && r.to_person_id === cursorId,
      )?.from_person_id;
      if (!sharedParent) {
        sharedParent = nextId();
        persons.push({ id: sharedParent, gender: 'M', birth_date: '1935-01-01', display_name: 'Grandparent' });
        relationships.push({
          id: nextId(),
          graph_domain: 'BIO_PARENTAGE',
          rel_type: 'BIO_PARENT_OF',
          from_person_id: sharedParent,
          to_person_id: cursorId,
          historical_status: 'ACTIVE',
        });
      }
      const sibId = nextId();
      persons.push({
        id: sibId,
        gender: step === 'SISTER' ? 'F' : 'M',
        display_name: step === 'ELDER_BROTHER' ? 'Elder Brother' : step === 'YOUNGER_BROTHER' ? 'Younger Brother' : 'Sister',
      });
      relationships.push({
        id: nextId(),
        graph_domain: 'BIO_PARENTAGE',
        rel_type: 'BIO_PARENT_OF',
        from_person_id: sharedParent,
        to_person_id: sibId,
        historical_status: 'ACTIVE',
      });
      if (step === 'ELDER_BROTHER') {
        relativeAges.push({ older_person_id: sibId, younger_person_id: cursorId });
      } else if (step === 'YOUNGER_BROTHER') {
        relativeAges.push({ older_person_id: cursorId, younger_person_id: sibId });
      }
      cursorId = sibId;
    } else if (step === 'SON' || step === 'DAUGHTER') {
      const childId = nextId();
      persons.push({
        id: childId,
        gender: step === 'DAUGHTER' ? 'F' : 'M',
        birth_date: '2000-01-01',
        display_name: step === 'DAUGHTER' ? 'Daughter' : 'Son',
      });
      relationships.push({
        id: nextId(),
        graph_domain: 'BIO_PARENTAGE',
        rel_type: 'BIO_PARENT_OF',
        from_person_id: cursorId,
        to_person_id: childId,
        historical_status: 'ACTIVE',
      });
      cursorId = childId;
    } else if (step === 'WIFE' || step === 'HUSBAND') {
      const spouseId = nextId();
      persons.push({
        id: spouseId,
        gender: step === 'WIFE' ? 'F' : 'M',
        display_name: step === 'WIFE' ? 'Wife' : 'Husband',
      });
      const [a, b] = cursorId < spouseId ? [cursorId, spouseId] : [spouseId, cursorId];
      relationships.push({
        id: nextId(),
        graph_domain: 'PARTNERSHIP',
        rel_type: 'SPOUSE_OF',
        from_person_id: a,
        to_person_id: b,
        historical_status: 'ACTIVE',
      });
      cursorId = spouseId;
    }
  }

  return resolveKinship(
    { persons, relationships, relativeAges },
    egoId,
    cursorId,
    { terminologyPack: packId, dialectOverrides },
  );
}

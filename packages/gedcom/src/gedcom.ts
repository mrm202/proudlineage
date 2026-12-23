import JSZip from 'jszip';
import type {
  DateQualifier,
  Gender,
  LivingStatus,
  PersonNameInput,
  PrivacyClass,
  RelationshipType,
} from '@proudlineage/contracts';

export interface GedcomLine {
  level: number;
  xref?: string;
  tag: string;
  value: string;
  children: GedcomLine[];
}

export interface StagedIndividual {
  xref: string;
  gender: Gender;
  living_status: LivingStatus;
  privacy_class: PrivacyClass;
  birth_date?: string | null;
  birth_date_qualifier?: DateQualifier;
  birth_date_phrase?: string | null;
  death_date?: string | null;
  death_date_qualifier?: DateQualifier;
  death_date_phrase?: string | null;
  names: PersonNameInput[];
  externalIds: Array<{ value: string; typeUri: string }>;
  negativeAssertions: string[];
  mediaRefs: string[];
}

export interface StagedFamily {
  xref: string;
  husbandXref?: string;
  wifeXref?: string;
  children: Array<{
    childXref: string;
    pedigree: 'BIRTH' | 'ADOPTED' | 'FOSTER';
    relType: RelationshipType;
  }>;
  marriageDate?: string | null;
  marriageDateQualifier?: DateQualifier;
  marriageDatePhrase?: string | null;
  customRoles: Array<{ role: 'OTHER'; phrase: string }>;
  divorced: boolean;
}

export interface ParsedGedcomResult {
  sourceVersion: string;
  individuals: StagedIndividual[];
  families: StagedFamily[];
  mediaFiles: string[];
  warnings: string[];
}

const MONTHS: Record<string, string> = {
  JAN: '01',
  FEB: '02',
  MAR: '03',
  APR: '04',
  MAY: '05',
  JUN: '06',
  JUL: '07',
  AUG: '08',
  SEP: '09',
  OCT: '10',
  NOV: '11',
  DEC: '12',
};

/**
 * Enforces GEDCOM 7.0 §10.2 strict UTF-8 / UTF-16 BOM decoding and strips banned
 * C0 controls (preserving TAB, LF, CR) and lone UTF-16 surrogates.
 */
export function decodeGedcomBuffer(buffer: Uint8Array): { text: string; warnings: string[] } {
  const warnings: string[] = [];
  let raw: string;

  // UTF-16 LE BOM (FF FE) or BE BOM (FE FF) auto-conversion for legacy 5.5.1 exports
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) {
    raw = new TextDecoder('utf-16le').decode(buffer.subarray(2));
    warnings.push('Auto-converted legacy UTF-16LE file to UTF-8.');
  } else if (buffer.length >= 2 && buffer[0] === 0xfe && buffer[1] === 0xff) {
    const swapped = new Uint8Array(buffer.length - 2);
    for (let i = 2; i + 1 < buffer.length; i += 2) {
      swapped[i - 2] = buffer[i + 1];
      swapped[i - 1] = buffer[i];
    }
    raw = new TextDecoder('utf-16le').decode(swapped);
    warnings.push('Auto-converted legacy UTF-16BE file to UTF-8.');
  } else {
    raw = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
  }

  // Strip leading U+FEFF BOM
  if (raw.charCodeAt(0) === 0xfeff) {
    raw = raw.slice(1);
  }

  // Strip banned C0 controls (0x00-0x08, 0x0B, 0x0C, 0x0E-0x1F) and lone surrogates per §10.2
  let strippedCount = 0;
  let cleaned = '';
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if ((code <= 0x08) || code === 0x0b || code === 0x0c || (code >= 0x0e && code <= 0x1f) || code === 0x7f) {
      strippedCount++;
      continue;
    }
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = raw.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        cleaned += raw[i] + raw[i + 1];
        i++;
        continue;
      }
      strippedCount++;
      continue;
    }
    if (code >= 0xdc00 && code <= 0xdfff) {
      strippedCount++;
      continue;
    }
    cleaned += raw[i];
  }

  if (strippedCount > 0) {
    warnings.push(`Stripped ${strippedCount} banned control/surrogate characters per GEDCOM 7.0 §10.2.`);
  }

  return { text: cleaned, warnings };
}

function parseLineTree(text: string): GedcomLine[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const roots: GedcomLine[] = [];
  const stack: GedcomLine[] = [];

  for (const rawLine of lines) {
    const match = /^(\d+)\s+(?:(@[^@]+@)\s+)?([A-Za-z0-9_]+)(?:\s(.*))?$/.exec(rawLine.trim());
    if (!match) continue;
    const level = Number(match[1]);
    const xref = match[2];
    const tag = match[3].toUpperCase();
    const value = match[4] ?? '';
    const node: GedcomLine = { level, xref, tag, value, children: [] };

    if (tag === 'CONT' && stack.length > 0) {
      stack[stack.length - 1].value += `\n${value}`;
      continue;
    }
    if (tag === 'CONC' && stack.length > 0) {
      stack[stack.length - 1].value += value;
      continue;
    }

    while (stack.length > 0 && stack[stack.length - 1].level >= level) {
      stack.pop();
    }
    if (stack.length === 0) {
      roots.push(node);
    } else {
      stack[stack.length - 1].children.push(node);
    }
    stack.push(node);
  }
  return roots;
}

function parseSingleIsoDate(token: string): string | null {
  const parts = token.trim().toUpperCase().split(/\s+/);
  if (parts.length === 1 && /^\d{4}$/.test(parts[0])) {
    return `${parts[0]}-01-01`;
  }
  if (parts.length === 2 && MONTHS[parts[0]] && /^\d{4}$/.test(parts[1])) {
    return `${parts[1]}-${MONTHS[parts[0]]}-01`;
  }
  if (parts.length === 3 && /^\d{1,2}$/.test(parts[0]) && MONTHS[parts[1]] && /^\d{4}$/.test(parts[2])) {
    return `${parts[2]}-${MONTHS[parts[1]]}-${parts[0].padStart(2, '0')}`;
  }
  return null;
}

/**
 * Normalizes GEDCOM dates:
 * - Inverted BET ... AND ... ranges into chronological order
 * - Dual dates (1648/9) into canonical DATE + PHRASE
 */
export function normalizeGedcomDate(rawValue: string): {
  date: string | null;
  qualifier: DateQualifier;
  phrase: string | null;
} {
  const trimmed = rawValue.trim();
  if (!trimmed) return { date: null, qualifier: 'EXACT', phrase: null };

  // Dual date like "1648/9" or "12 FEB 1648/49"
  const dualMatch = /^(.*?)(\d{4})\/(\d{1,4})(.*)$/.exec(trimmed);
  if (dualMatch) {
    const yearStart = Number(dualMatch[2]);
    const suffix = dualMatch[3];
    const nextYear = suffix.length <= 2 ? `${String(yearStart).slice(0, 4 - suffix.length)}${suffix}` : suffix;
    const prefix = dualMatch[1].trim();
    const canonical = parseSingleIsoDate(`${prefix ? prefix + ' ' : ''}${nextYear}`);
    return {
      date: canonical,
      qualifier: 'EXACT',
      phrase: trimmed,
    };
  }

  // Inverted BET ... AND ... range
  const betMatch = /^BET\s+(.+?)\s+AND\s+(.+)$/i.exec(trimmed);
  if (betMatch) {
    const d1 = parseSingleIsoDate(betMatch[1]);
    const d2 = parseSingleIsoDate(betMatch[2]);
    if (d1 && d2 && d1 > d2) {
      return {
        date: d2,
        qualifier: 'BET',
        phrase: `BET ${betMatch[2]} AND ${betMatch[1]}`,
      };
    }
    return {
      date: d1,
      qualifier: 'BET',
      phrase: trimmed,
    };
  }

  let qualifier: DateQualifier = 'EXACT';
  let body = trimmed;
  if (/^ABT\s+/i.test(body)) {
    qualifier = 'ABT';
    body = body.replace(/^ABT\s+/i, '');
  } else if (/^BEF\s+/i.test(body)) {
    qualifier = 'BEF';
    body = body.replace(/^BEF\s+/i, '');
  } else if (/^AFT\s+/i.test(body)) {
    qualifier = 'AFT';
    body = body.replace(/^AFT\s+/i, '');
  }

  const iso = parseSingleIsoDate(body);
  return {
    date: iso,
    qualifier,
    phrase: iso ? null : trimmed,
  };
}

function cleanGedcomName(raw: string): { full: string; given: string | null; surname: string | null } {
  const slashMatch = /^(.*?)\/([^/]*)\/(.*)$/.exec(raw);
  if (!slashMatch) {
    return { full: raw.trim(), given: raw.trim() || null, surname: null };
  }
  const given = `${slashMatch[1]} ${slashMatch[3]}`.replace(/\s+/g, ' ').trim();
  const surname = slashMatch[2].trim();
  const full = `${given} ${surname}`.trim();
  return { full, given: given || null, surname: surname || null };
}

function inferLivingStatusFailClosed(birthDate: string | null, hasDeathTag: boolean): {
  living_status: LivingStatus;
  privacy_class: PrivacyClass;
} {
  if (hasDeathTag) {
    return { living_status: 'DECEASED', privacy_class: 'PUBLIC_DECEASED' };
  }
  if (birthDate) {
    const yr = Number(birthDate.slice(0, 4));
    if (!Number.isNaN(yr) && new Date().getUTCFullYear() - yr >= 115) {
      return { living_status: 'DECEASED', privacy_class: 'PUBLIC_DECEASED' };
    }
    return { living_status: 'LIVING', privacy_class: 'FAMILY_LIVING' };
  }
  // Undated/recent individuals default fail-closed to UNKNOWN / FAMILY_LIVING
  return { living_status: 'UNKNOWN', privacy_class: 'FAMILY_LIVING' };
}

/**
 * Parses raw GEDCOM text (7.0 or 5.5.1) or .gdz GEDZIP archive into staged records.
 */
export async function parseGedcomInput(inputBytes: Uint8Array, filename = 'import.ged'): Promise<ParsedGedcomResult> {
  const warnings: string[] = [];
  const mediaFiles: string[] = [];
  let gedBytes = inputBytes;

  // Detect ZIP / .gdz signature ("PK\x03\x04")
  if (filename.toLowerCase().endsWith('.gdz') || (inputBytes[0] === 0x50 && inputBytes[1] === 0x4b)) {
    const zip = await JSZip.loadAsync(inputBytes);
    const gedEntry = zip.file('gedcom.ged') ?? Object.values(zip.files).find((f) => f.name.toLowerCase().endsWith('.ged'));
    if (!gedEntry) {
      throw new Error('Invalid .gdz GEDZIP archive: missing gedcom.ged');
    }
    gedBytes = await gedEntry.async('uint8array');
    for (const entryName of Object.keys(zip.files)) {
      if (!zip.files[entryName].dir && entryName !== gedEntry.name) {
        mediaFiles.push(decodeURIComponent(entryName));
      }
    }
  }

  const decoded = decodeGedcomBuffer(gedBytes);
  warnings.push(...decoded.warnings);
  const tree = parseLineTree(decoded.text);

  const head = tree.find((n) => n.tag === 'HEAD');
  const sourceVersion =
    head?.children.find((c) => c.tag === 'GEDC')?.children.find((c) => c.tag === 'VERS')?.value ?? '5.5.1';

  const individuals: StagedIndividual[] = [];
  const families: StagedFamily[] = [];

  for (const rec of tree) {
    if (rec.tag === 'INDI' && rec.xref) {
      const sexRaw = rec.children.find((c) => c.tag === 'SEX')?.value.trim().toUpperCase();
      const gender: Gender = sexRaw === 'M' || sexRaw === 'F' || sexRaw === 'X' ? sexRaw : 'U';

      const names: PersonNameInput[] = [];
      for (const nameNode of rec.children.filter((c) => c.tag === 'NAME')) {
        const parsed = cleanGedcomName(nameNode.value);
        const typeNode = nameNode.children.find((c) => c.tag === 'TYPE')?.value.trim().toUpperCase();
        const lang = nameNode.children.find((c) => c.tag === 'LANG')?.value.trim() || 'en';
        const nameRole =
          typeNode === 'MAIDEN' || typeNode === 'MARRIED' || typeNode === 'NICKNAME'
            ? typeNode
            : 'BIRTH';
        names.push({
          name_type: nameRole,
          lang_script: lang,
          full_name: parsed.full,
          given_name: parsed.given,
          surname: parsed.surname,
          is_primary: names.length === 0,
        });

        // Migrate 5.5.1 ROMN / FONE -> TRAN + BCP 47 LANG
        for (const sub of nameNode.children) {
          if (sub.tag === 'TRAN' || sub.tag === 'ROMN' || sub.tag === 'FONE') {
            const subParsed = cleanGedcomName(sub.value);
            const subLang =
              sub.children.find((c) => c.tag === 'LANG')?.value.trim() ||
              (sub.tag === 'ROMN' ? 'hi-Latn' : 'en');
            names.push({
              name_type: nameRole,
              lang_script: subLang,
              full_name: subParsed.full,
              given_name: subParsed.given,
              surname: subParsed.surname,
              is_primary: false,
            });
          }
        }
      }

      if (names.length === 0) {
        names.push({ name_type: 'BIRTH', lang_script: 'en', full_name: rec.xref, is_primary: true });
      }

      const birt = rec.children.find((c) => c.tag === 'BIRT');
      const birtDateRaw = birt?.children.find((c) => c.tag === 'DATE')?.value ?? '';
      const birtNorm = normalizeGedcomDate(birtDateRaw);

      const deat = rec.children.find((c) => c.tag === 'DEAT');
      const deatDateRaw = deat?.children.find((c) => c.tag === 'DATE')?.value ?? '';
      const deatNorm = normalizeGedcomDate(deatDateRaw);

      // Uppercase 5.5.1 RESN privacy tags (CONFIDENTIAL / PRIVACY)
      const resn = rec.children.find((c) => c.tag === 'RESN')?.value.trim().toUpperCase();
      const status = inferLivingStatusFailClosed(birtNorm.date, Boolean(deat));
      const privacyClass: PrivacyClass =
        resn === 'CONFIDENTIAL' || resn === 'PRIVACY' ? 'ONLY_ME' : status.privacy_class;

      // Convert legacy AFN / RIN / RFN -> EXID + URI TYPE
      const externalIds: Array<{ value: string; typeUri: string }> = [];
      for (const child of rec.children) {
        if (child.tag === 'EXID') {
          const typeUri = child.children.find((c) => c.tag === 'TYPE')?.value.trim() || 'https://proudlineage.app/exid';
          externalIds.push({ value: child.value.trim(), typeUri });
        } else if (child.tag === 'AFN' || child.tag === 'RIN' || child.tag === 'RFN') {
          externalIds.push({
            value: child.value.trim(),
            typeUri: `https://gedcom.io/terms/v7/legacy-${child.tag.toLowerCase()}`,
          });
        }
      }

      // Preserve NO negative assertions
      const negativeAssertions = rec.children
        .filter((c) => c.tag === 'NO')
        .map((c) => c.value.trim());

      const mediaRefs = rec.children
        .filter((c) => c.tag === 'OBJE')
        .map((c) => c.value.trim() || c.children.find((s) => s.tag === 'FILE')?.value.trim() || '')
        .filter(Boolean)
        .map((p) => decodeURIComponent(p));

      individuals.push({
        xref: rec.xref,
        gender,
        living_status: status.living_status,
        privacy_class: privacyClass,
        birth_date: birtNorm.date,
        birth_date_qualifier: birtNorm.qualifier,
        birth_date_phrase: birtNorm.phrase,
        death_date: deatNorm.date,
        death_date_qualifier: deatNorm.qualifier,
        death_date_phrase: deatNorm.phrase,
        names,
        externalIds,
        negativeAssertions,
        mediaRefs,
      });
    } else if (rec.tag === 'FAM' && rec.xref) {
      const husbandXref = rec.children.find((c) => c.tag === 'HUSB')?.value.trim();
      const wifeXref = rec.children.find((c) => c.tag === 'WIFE')?.value.trim();
      const children: StagedFamily['children'] = [];
      for (const ch of rec.children.filter((c) => c.tag === 'CHIL')) {
        // Uppercase 5.5.1 PEDI enumerations (BIRTH, ADOPTED, FOSTER)
        const pediRaw = ch.children.find((s) => s.tag === 'PEDI')?.value.trim().toUpperCase();
        const pedigree = pediRaw === 'ADOPTED' || pediRaw === 'FOSTER' ? pediRaw : 'BIRTH';
        const relType: RelationshipType =
          pedigree === 'ADOPTED'
            ? 'ADOPTIVE_PARENT_OF'
            : pedigree === 'FOSTER'
              ? 'FOSTER_PARENT_OF'
              : 'BIO_PARENT_OF';
        children.push({ childXref: ch.value.trim(), pedigree, relType });
      }

      const marr = rec.children.find((c) => c.tag === 'MARR');
      const marrDate = normalizeGedcomDate(marr?.children.find((s) => s.tag === 'DATE')?.value ?? '');
      const divorced = rec.children.some((c) => c.tag === 'DIV');

      // Map custom RELA tags to ROLE OTHER + PHRASE
      const customRoles: StagedFamily['customRoles'] = [];
      for (const asso of rec.children.filter((c) => c.tag === 'ASSO' || c.tag === 'RELA')) {
        const val = asso.value.trim();
        if (val) customRoles.push({ role: 'OTHER', phrase: val });
      }

      families.push({
        xref: rec.xref,
        husbandXref,
        wifeXref,
        children,
        marriageDate: marrDate.date,
        marriageDateQualifier: marrDate.qualifier,
        marriageDatePhrase: marrDate.phrase,
        customRoles,
        divorced,
      });
    }
  }

  return { sourceVersion, individuals, families, mediaFiles, warnings };
}

export interface ExportVaultPayload {
  vaultId: string;
  vaultName: string;
  persons: Array<{
    id: string;
    gender: Gender;
    living_status: LivingStatus;
    privacy_class: PrivacyClass;
    birth_date?: string | null;
    death_date?: string | null;
    names: PersonNameInput[];
  }>;
  relationships: Array<{
    id: string;
    graph_domain: string;
    rel_type: string;
    from_person_id: string;
    to_person_id: string;
    historical_status: string;
  }>;
  assertions: unknown[];
}

function formatGedcom7Date(isoDate?: string | null): string | null {
  if (!isoDate) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!m) return null;
  const revMonths = Object.entries(MONTHS).find(([, num]) => num === m[2])?.[0] ?? 'JAN';
  return `${Number(m[3])} ${revMonths} ${m[1]}`;
}

/**
 * Exports an entire ProudLineage vault into a compliant GEDCOM 7.0 text + .gdz GEDZIP buffer
 * bundling gedcom.ged and provenance/assertions.json.
 */
export async function exportVaultToGedzip(vault: ExportVaultPayload): Promise<{
  gedcomText: string;
  gedzipBuffer: Uint8Array;
}> {
  const lines: string[] = [
    '0 HEAD',
    '1 GEDC',
    '2 VERS 7.0',
    '1 SOUR PROUDLINEAGE',
    '2 VERS 3.0.0',
    `2 NAME ${vault.vaultName}`,
  ];

  const xrefByPersonId = new Map<string, string>();
  vault.persons.forEach((p, idx) => xrefByPersonId.set(p.id, `@I${idx + 1}@`));

  for (const person of vault.persons) {
    const xref = xrefByPersonId.get(person.id)!;
    lines.push(`0 ${xref} INDI`);
    const primary = person.names.find((n) => n.is_primary) ?? person.names[0];
    if (primary) {
      const given = primary.given_name ?? primary.full_name;
      const surname = primary.surname ?? '';
      lines.push(`1 NAME ${given} /${surname}/`);
      lines.push(`2 LANG ${primary.lang_script || 'en'}`);
      for (const alt of person.names) {
        if (alt === primary) continue;
        lines.push(`2 TRAN ${alt.given_name ?? alt.full_name} /${alt.surname ?? ''}/`);
        lines.push(`3 LANG ${alt.lang_script || 'en'}`);
      }
    }
    lines.push(`1 SEX ${person.gender}`);
    if (person.birth_date) {
      const fd = formatGedcom7Date(person.birth_date);
      if (fd) {
        lines.push('1 BIRT');
        lines.push(`2 DATE ${fd}`);
      }
    }
    if (person.living_status === 'DECEASED' || person.death_date) {
      lines.push('1 DEAT Y');
      const fd = formatGedcom7Date(person.death_date);
      if (fd) lines.push(`2 DATE ${fd}`);
    }
    if (person.privacy_class === 'ONLY_ME') {
      lines.push('1 RESN CONFIDENTIAL');
    }
    lines.push(`1 EXID ${person.id}`);
    lines.push('2 TYPE https://proudlineage.app/person');
  }

  // Build FAM records from PARTNERSHIP and PARENT_OF edges
  let famSeq = 1;
  const spousePairs = vault.relationships.filter(
    (r) => r.graph_domain === 'PARTNERSHIP' && r.historical_status !== 'SUPERSEDED',
  );
  for (const sp of spousePairs) {
    const famXref = `@F${famSeq++}@`;
    lines.push(`0 ${famXref} FAM`);
    const h = xrefByPersonId.get(sp.from_person_id);
    const w = xrefByPersonId.get(sp.to_person_id);
    if (h) lines.push(`1 HUSB ${h}`);
    if (w) lines.push(`1 WIFE ${w}`);
    if (sp.historical_status === 'ENDED_DIVORCE') lines.push('1 DIV Y');

    // Attach children shared by either spouse
    const childEdges = vault.relationships.filter(
      (r) =>
        (r.graph_domain === 'BIO_PARENTAGE' || r.graph_domain === 'LEGAL_SOCIAL') &&
        (r.from_person_id === sp.from_person_id || r.from_person_id === sp.to_person_id),
    );
    const seenChildren = new Set<string>();
    for (const ce of childEdges) {
      if (seenChildren.has(ce.to_person_id)) continue;
      seenChildren.add(ce.to_person_id);
      const cx = xrefByPersonId.get(ce.to_person_id);
      if (!cx) continue;
      lines.push(`1 CHIL ${cx}`);
      if (ce.rel_type === 'ADOPTIVE_PARENT_OF') lines.push('2 PEDI ADOPTED');
      else if (ce.rel_type === 'FOSTER_PARENT_OF') lines.push('2 PEDI FOSTER');
      else lines.push('2 PEDI BIRTH');
    }
  }

  lines.push('0 TRLR');
  const gedcomText = lines.join('\n') + '\n';

  const zip = new JSZip();
  zip.file('gedcom.ged', gedcomText);
  zip.file(
    'provenance/assertions.json',
    JSON.stringify(
      {
        vaultId: vault.vaultId,
        vaultName: vault.vaultName,
        exportedAt: new Date().toISOString(),
        assertions: vault.assertions,
      },
      null,
      2,
    ),
  );

  const gedzipBuffer = await zip.generateAsync({ type: 'uint8array' });
  return { gedcomText, gedzipBuffer };
}

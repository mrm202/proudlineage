import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { exportVaultToGedzip, normalizeGedcomDate, parseGedcomInput } from '../gedcom.js';

describe('GEDCOM 7.0 & 5.5.1 Bidirectional Engine', () => {
  it('normalizes inverted BET ranges and dual dates (1648/9)', () => {
    const inv = normalizeGedcomDate('BET 1950 AND 1940');
    assert.equal(inv.qualifier, 'BET');
    assert.equal(inv.date, '1940-01-01');
    assert.equal(inv.phrase, 'BET 1940 AND 1950');

    const dual = normalizeGedcomDate('12 FEB 1648/9');
    assert.equal(dual.date, '1649-02-12');
    assert.equal(dual.phrase, '12 FEB 1648/9');
  });

  it('parses legacy 5.5.1 with BOM, ROMN->TRAN, AFN->EXID, PEDI ADOPTED, and fail-closed living status', async () => {
    const sample551 =
      '\uFEFF0 HEAD\n1 GEDC\n2 VERS 5.5.1\n' +
      '0 @I1@ INDI\n1 NAME हरीश /शर्मा/\n2 ROMN Harish /Sharma/\n1 SEX M\n1 AFN 99X1-22\n1 NO MARR\n' +
      '0 @I2@ INDI\n1 NAME Kabir /Sharma/\n1 SEX M\n1 BIRT\n2 DATE 1991\n' +
      '0 @F1@ FAM\n1 HUSB @I1@\n1 CHIL @I2@\n2 PEDI adopted\n0 TRLR\n';

    const parsed = await parseGedcomInput(new TextEncoder().encode(sample551), 'legacy.ged');
    assert.equal(parsed.individuals.length, 2);
    assert.equal(parsed.individuals[0].living_status, 'UNKNOWN'); // fail-closed when undated
    assert.equal(parsed.individuals[0].names.length, 2);
    assert.equal(parsed.individuals[0].names[1].lang_script, 'hi-Latn');
    assert.equal(parsed.individuals[0].externalIds[0].value, '99X1-22');
    assert.deepEqual(parsed.individuals[0].negativeAssertions, ['MARR']);
    assert.equal(parsed.families[0].children[0].pedigree, 'ADOPTED');
  });

  it('round-trips vault export to .gdz GEDZIP and parses it cleanly', async () => {
    const exported = await exportVaultToGedzip({
      vaultId: 'v1',
      vaultName: 'Sharma Family',
      persons: [
        {
          id: 'p1',
          gender: 'M',
          living_status: 'LIVING',
          privacy_class: 'FAMILY_LIVING',
          birth_date: '1962-04-10',
          names: [
            { name_type: 'BIRTH', lang_script: 'en', full_name: 'Rajesh Sharma', given_name: 'Rajesh', surname: 'Sharma', is_primary: true },
            { name_type: 'BIRTH', lang_script: 'hi-Deva', full_name: 'राजेश शर्मा', given_name: 'राजेश', surname: 'शर्मा', is_primary: false },
          ],
        },
        {
          id: 'p2',
          gender: 'F',
          living_status: 'LIVING',
          privacy_class: 'FAMILY_LIVING',
          birth_date: '1966-11-02',
          names: [
            { name_type: 'MARRIED', lang_script: 'en', full_name: 'Kavita Sharma', given_name: 'Kavita', surname: 'Sharma', is_primary: true },
          ],
        },
      ],
      relationships: [
        { id: 'r1', graph_domain: 'PARTNERSHIP', rel_type: 'SPOUSE_OF', from_person_id: 'p1', to_person_id: 'p2', historical_status: 'ACTIVE' },
      ],
      assertions: [{ id: 'a1', status: 'ACCEPTED' }],
    });

    const reparsed = await parseGedcomInput(exported.gedzipBuffer, 'export.gdz');
    assert.equal(reparsed.sourceVersion, '7.0');
    assert.equal(reparsed.individuals.length, 2);
    assert.ok(reparsed.mediaFiles.includes('provenance/assertions.json'));
  });
});

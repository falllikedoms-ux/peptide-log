import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, looksLikeDoseCsv, csvToRecords } from '../js/importer.js';

const OLD = [
  'date,time,compound,type,amount,unit,syringe_units,route,site,vial,cycle,notes',
  '"2026-11-01","08:00","BPC-157","peptide","250","mcg","10","SubQ","Abdomen L","5 mg","","felt fine"',
  '"2026-11-02","08:00","Oil, Test E","hormone","100","mg","","IM","Glute R","","","say ""hi"""',
  '"2026-11-03","08:00","BPC-157","peptide","300","mcg","12","SubQ","Abdomen R","","",""',
  '"2026-11-03","09:00","Fish oil","amino","2","g","","Oral","","","",""',
].join('\n');

test('parseCsv handles quotes, commas and doubled quotes', () => {
  const rows = parseCsv(OLD);
  assert.equal(rows.length, 5);
  assert.equal(rows[2][2], 'Oil, Test E');
  assert.equal(rows[2][11], 'say "hi"');
});

test('detects a doses CSV but not JSON', () => {
  assert.ok(looksLikeDoseCsv(OLD));
  assert.ok(!looksLikeDoseCsv('{"doses":[]}'));
});

test('rebuilds compounds with type and latest dose as default', () => {
  let n = 0;
  const { compounds, doses } = csvToRecords(OLD, [], () => `c${++n}`);
  assert.deepEqual(compounds.map((c) => [c.name, c.category, c.defaultDose, c.defaultUnit, c.route]), [
    ['BPC-157', 'peptide', 300, 'mcg', 'SubQ'],
    ['Oil, Test E', 'hormone', 100, 'mg', 'IM'],
    ['Fish oil', 'amino', 2, 'g', 'Oral'],
  ]);
  assert.equal(doses.length, 4);
  assert.equal(doses[0].units, 10);
  assert.equal(doses[1].units, undefined);
  assert.equal(doses[1].compoundId, 'c2');
});

test('reuses compounds already on the device by name', () => {
  const { compounds, doses } = csvToRecords(OLD, [{ id: 'x', name: 'bpc-157' }], () => 'new');
  assert.ok(!compounds.some((c) => c.name === 'BPC-157'));
  assert.equal(doses[0].compoundId, 'x');
});

test('a dose CSV run twice gives the same dose ids', () => {
  const a = csvToRecords(OLD, [{ id: 'x', name: 'BPC-157' }]).doses[0].id;
  const b = csvToRecords(OLD, [{ id: 'x', name: 'BPC-157' }]).doses[0].id;
  assert.equal(a, b);
});

test('one-line JSON is not mistaken for a doses CSV', async () => {
  const { looksLikeDoseCsv } = await import('../js/importer.js');
  assert.equal(looksLikeDoseCsv('{"compounds":[{"name":"x"}],"doses":[{"date":"2026-12-16"}]}'), false);
  assert.equal(looksLikeDoseCsv('  [{"compound":"x","date":"2026-12-16"}]'), false);
  assert.equal(looksLikeDoseCsv('date,compound,amount\n2026-12-16,x,1'), true);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { pillsForDose, bottleStatus, isBottle } from '../js/calc.js';

const bottle = { id: 'b1', kind: 'bottle', compoundId: 'c1', count: 100, countUnit: 'softgels', perPill: 2000, perPillUnit: 'IU', openedOn: '2026-01-01', alertDays: 7 };
const dose = (date, amount, unit, extra = {}) => ({ vialId: 'b1', compoundId: 'c1', date, amount, unit, ...extra });

test('isBottle only for bottle kind', () => {
  assert.equal(isBottle(bottle), true);
  assert.equal(isBottle({ amount: 5, unit: 'mg' }), false);
});

test('count units count directly; strengths divide; unknown counts as one', () => {
  assert.equal(pillsForDose(bottle, { amount: 2, unit: 'caps' }), 2);
  assert.equal(pillsForDose(bottle, { amount: 4000, unit: 'IU' }), 2);
  assert.equal(pillsForDose({ perPill: 300, perPillUnit: 'mg' }, { amount: 600, unit: 'mg' }), 2);
  assert.equal(pillsForDose({ perPill: 0.5, perPillUnit: 'g' }, { amount: 1000, unit: 'mg' }), 2);
  assert.equal(pillsForDose({}, { amount: 600, unit: 'mg' }), 1);
  assert.equal(pillsForDose(bottle, { amount: 0, unit: 'caps' }), 0);
});

test('left and run-out from recent use', () => {
  const doses = [];
  for (let d = 1; d <= 10; d++) doses.push(dose(`2026-01-${String(d).padStart(2, '0')}`, 2000, 'IU'));
  doses.push({ ...dose('2026-01-05', 1, 'caps'), vialId: 'other' });
  const s = bottleStatus(bottle, doses, '2026-01-10');
  assert.equal(s.left, 90);
  assert.equal(s.perDay, 1);
  assert.equal(s.daysLeft, 90);
  assert.equal(s.low, false);
});

test('low when within the alert window', () => {
  const b = { ...bottle, count: 16 };
  const doses = [];
  for (let d = 1; d <= 5; d++) doses.push(dose(`2026-01-0${d}`, 2, 'softgels'));
  const s = bottleStatus(b, doses, '2026-01-05');
  assert.equal(s.left, 6);
  assert.equal(s.daysLeft, 3);
  assert.equal(s.low, true);
});

test('falls back to protocols when there is no history yet', () => {
  const b = { ...bottle, openedOn: '2026-01-10', count: 60, countUnit: 'caps', perPill: '', perPillUnit: '' };
  const protocols = [{ compoundId: 'c1', frequency: 'daily', times: [], dose: 2, unit: 'caps', active: true }];
  const s = bottleStatus(b, [], '2026-01-10', protocols);
  assert.equal(s.perDay, 2);
  assert.equal(s.daysLeft, 30);
  assert.equal(s.low, false);
});

test('no rate: low at 15% left; empty is always low', () => {
  assert.equal(bottleStatus({ ...bottle, count: 10, openedOn: '2026-01-10' }, [], '2026-01-10').low, false);
  const s = bottleStatus({ ...bottle, count: 2, openedOn: '2026-01-09' }, [dose('2026-01-09', 4000, 'IU')], '2026-01-10');
  assert.equal(s.left, 0);
  assert.equal(s.low, true);
});

test('custom alert window', () => {
  const b = { ...bottle, count: 30, alertDays: 14 };
  const doses = [1, 2, 3].map((d) => dose(`2026-01-0${d}`, 2000, 'IU'));
  const s = bottleStatus(b, doses, '2026-01-03');
  assert.equal(s.daysLeft, 27);
  assert.equal(s.low, false);
  assert.equal(bottleStatus({ ...b, alertDays: 30 }, doses, '2026-01-03').low, true);
});

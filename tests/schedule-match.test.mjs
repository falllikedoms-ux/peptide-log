import test from 'node:test';
import assert from 'node:assert/strict';
import { scheduledDoses, protocolDoseCount } from '../js/calc.js';

const anavar = { id: 'pa', compoundId: 'a', frequency: 'daily', everyN: 1, weekdays: [], times: ['06:30', '21:00'], startDate: '2026-12-06', endDate: '', weeksOn: 0, weeksOff: 0, active: true };
const hgh = { id: 'ph', compoundId: 'h', frequency: 'daily', everyN: 1, weekdays: [], times: [], startDate: '2026-12-06', endDate: '', weeksOn: 0, weeksOff: 0, active: true };

test('doses logged on their own fill open slots of the same compound, in time order', () => {
  const doses = [
    { id: '1', compoundId: 'a', date: '2026-12-16', time: '20:30' },
    { id: '2', compoundId: 'a', date: '2026-12-16', time: '06:30' },
    { id: '3', compoundId: 'h', date: '2026-12-16', time: '20:00' },
    { id: '4', compoundId: 'x', date: '2026-12-16', time: '07:00' },
  ];
  const items = scheduledDoses([anavar, hgh], doses, '2026-12-16');
  const byKey = Object.fromEntries(items.map((it) => [`${it.p.id}:${it.slot}`, it.done?.id]));
  assert.equal(byKey['pa:0'], '2');
  assert.equal(byKey['pa:1'], '1');
  assert.equal(byKey['ph:0'], '3');
  assert.ok(items.every((it) => it.matched));
});

test('linked doses win; a dose covers only one slot; other days and compounds do not match', () => {
  const doses = [
    { id: 'L', compoundId: 'a', date: '2026-12-16', time: '21:00', protocolId: 'pa', slot: 1 },
    { id: 'U', compoundId: 'a', date: '2026-12-16', time: '06:30' },
    { id: 'Y', compoundId: 'a', date: '2026-12-15', time: '06:30' },
  ];
  const items = scheduledDoses([anavar], doses, '2026-12-16');
  assert.equal(items[0].done.id, 'U');
  assert.equal(items[0].matched, true);
  assert.equal(items[1].done.id, 'L');
  assert.equal(items[1].matched, false);
});

test('only one unlinked dose leaves the second slot open', () => {
  const items = scheduledDoses([anavar], [{ id: 'U', compoundId: 'a', date: '2026-12-16', time: '06:30' }], '2026-12-16');
  assert.equal(items[0].done.id, 'U');
  assert.equal(items[1].done, null);
});

test('dose linked to a deleted protocol can still be matched; days before the start are not', () => {
  const doses = [
    { id: 'D', compoundId: 'h', date: '2026-12-16', protocolId: 'gone' },
    { id: 'E', compoundId: 'h', date: '2026-12-01' },
  ];
  assert.equal(scheduledDoses([hgh], doses, '2026-12-16')[0].done.id, 'D');
  assert.equal(scheduledDoses([hgh], doses, '2026-12-01').length, 0);
  assert.equal(protocolDoseCount(hgh, [hgh], doses), 1);
});

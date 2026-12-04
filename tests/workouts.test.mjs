import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXERCISES, DAYS, exercisesFor, sessionId, suggestDay, nPlan, rowCount, repsStart,
  lastFor, lastWeight, fmtSets, doneCount, planTotals, workoutLines,
} from '../js/workouts.js';
import { buildSummary } from '../js/health.js';

const ex = (id) => EXERCISES.find((x) => x.id === id);

test('every exercise belongs to a real day and ids are unique', () => {
  const ids = EXERCISES.map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const e of EXERCISES) assert.ok(e.day >= 1 && e.day <= DAYS.length, e.id);
  assert.equal(exercisesFor(5).length, 4);
});

test('session ids are stable per date and day', () => {
  assert.equal(sessionId('2026-12-03', 4), '2026-12-03_h4');
});

test('weekdays map to days; weekends fall back to day 1', () => {
  assert.equal(suggestDay('2026-12-03'), 4); // Thursday
  assert.equal(suggestDay('2026-12-01'), 2); // Tuesday
  assert.equal(suggestDay('2026-11-28'), 1); // Saturday
  assert.equal(suggestDay('2026-11-29'), 1); // Sunday
});

test('planned sets include the extra right-side set on rows', () => {
  assert.equal(nPlan(ex('h5row')), 3);
  assert.equal(nPlan(ex('h4cg')), 1);
  assert.equal(nPlan(ex('h3yoga')), 1);
});

test('row count follows cnt, never below one, never below logged sets without cnt', () => {
  assert.equal(rowCount(ex('h4press'), undefined), 2);
  assert.equal(rowCount(ex('h4press'), { cnt: 4 }), 4);
  assert.equal(rowCount(ex('h4press'), { cnt: 0 }), 1);
  assert.equal(rowCount(ex('h4press'), { sets: [{}, {}, {}] }), 3);
  assert.equal(rowCount(ex('h4press'), { cnt: 1, sets: [{}, {}, {}] }), 1);
});

test('rep placeholder is the start of the range', () => {
  assert.equal(repsStart(ex('h4press')), 6);
  assert.equal(repsStart(ex('h2bsq')), 8);
});

test('last time finds the latest earlier session with data', () => {
  const ws = [
    { date: '2026-11-17', ex: { h1incl: { sets: [{ w: '30', r: '10' }] } } },
    { date: '2026-11-28', ex: { h1incl: { sets: [{ w: '45', r: '10' }] } } },
    { date: '2026-12-03', ex: { h1incl: { sets: [{ w: '50', r: '8' }] } } },
    { date: '2026-11-30', ex: { h1incl: { sets: [{ w: '', r: '' }] } } },
  ];
  assert.equal(lastFor(ws, 'h1incl', '2026-12-03').date, '2026-11-28');
  assert.equal(lastFor(ws, 'h1incl', '2026-11-17'), null);
  assert.equal(lastFor(ws, 'h4lat', '2026-12-03'), null);
});

test('last weight is the final set that has a weight', () => {
  assert.equal(lastWeight({ sets: [{ w: '25' }, { w: '45' }, { w: '' }] }), '45');
  assert.equal(lastWeight({ sets: [{ w: '' }] }), '');
  assert.equal(lastWeight(undefined), '');
});

test('set formatting groups an unchanged weight and spells out changes', () => {
  const db = ex('h4press');
  assert.equal(fmtSets(db, { sets: [{ w: '45', r: '10' }, { w: '45', r: '12' }] }), '45 lb each x 10, 12');
  assert.equal(fmtSets(db, { sets: [{ w: '25', r: '10' }, { w: '45', r: '12' }] }), '25 lb each x 10 / 45 lb each x 12');
  assert.equal(fmtSets(ex('h4cg'), { sets: [{ r: '20' }, { r: '11' }] }), '20, 11');
  assert.equal(fmtSets(ex('h5cable'), { sets: [{ w: '3', r: '10' }] }), '3 bands x 10');
  assert.equal(fmtSets(ex('h4push'), { sets: [{ w: '80', r: '12' }] }, 'kg'), '80 kg x 12');
  assert.equal(fmtSets(db, { sets: [] }), '');
});

test('progress counts done sets and respects removed sets', () => {
  const s = { ex: { h4press: { cnt: 3, sets: [{ d: true }, { d: true }, { d: false }] }, h4cg: { sets: [{ d: true }] } } };
  const t = planTotals(4, s);
  // press 3 + lat 2 + pushdown 2 + close-grip 1 + leg raise 2
  assert.equal(t.total, 10);
  assert.equal(t.done, 3);
  assert.equal(doneCount(s), 3);
  assert.deepEqual(planTotals(4, null), { total: 9, done: 0 });
});

test('workout lines read well in a pasted summary', () => {
  const lines = workoutLines({
    day: 5, sleep: '6', note: 'felt good',
    ex: {
      h5pull: { name: 'Pull-ups', lat: 'Tight', sets: [{ r: '6' }, { r: '5' }], note: 'strict' },
      h3yoga: { name: 'P90X Yoga X', min: '60', d: true, sets: [] },
      h4lat: { name: 'DB Lateral Raise', sets: [] },
    },
  });
  assert.deepEqual(lines, [
    '- Workout: Day 5 Back, sleep 6 h',
    '  - Pull-ups: 6, 5 [lat: Tight] (strict)',
    '  - P90X Yoga X: 60 min (done)',
    '  - Notes: felt good',
  ]);
});

test('older sessions keep their saved title and names', () => {
  const lines = workoutLines({ day: 1, title: 'Restart plan, Day 1 Push', ex: { d1bench: { name: 'DB Flat Bench Press', sets: [{ w: '35', r: '12' }] } } });
  assert.equal(lines[0], '- Workout: Restart plan, Day 1 Push');
  assert.equal(lines[1], '  - DB Flat Bench Press: 35 lb x 12');
});

test('the Claude summary includes workouts on their day', () => {
  const state = {
    compounds: [], doses: [], checkins: [{ date: '2026-12-03', weight: 204, fasted: true, readings: [] }], labs: [],
    settings: { weightUnit: 'lb' },
    workouts: [{ id: 'a', date: '2026-12-03', day: 4, sleep: '6', ex: { h4cg: { name: 'Close-Grip Push-up', sets: [{ r: '20' }, { r: '11' }] } } }],
  };
  const text = buildSummary(state, { from: '2026-12-03', to: '2026-12-03' });
  assert.match(text, /Weight: 204 lb \(fasted\)/);
  assert.match(text, /- Workout: Day 4 Shoulders, sleep 6 h/);
  assert.match(text, /Close-Grip Push-up: 20, 11/);
});

test('a summary day with only a workout is not skipped', () => {
  const state = { compounds: [], doses: [], checkins: [], labs: [], settings: {}, workouts: [{ id: 'a', date: '2026-12-02', day: 3, ex: { h3yoga: { name: 'P90X Yoga X', min: '45', sets: [] } } }] };
  assert.match(buildSummary(state, { from: '2026-12-01', to: '2026-12-03' }), /P90X Yoga X: 45 min/);
});

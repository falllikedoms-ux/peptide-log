// Workout program and pure helpers: no DOM, no storage. Tested in
// tests/workouts.test.mjs. Exercise names, rep ranges and form cues only; the
// weights you lift live in your own logs on your device.

import { parseYmd } from './calc.js';

export const PROGRAM = 'Hard Sets';
export const HINT = 'Warm up with 1-3 lighter sets, then take the work sets hard. Rest 2-3 minutes. Beat last time\'s reps or weight.';

export const DAYS = [
  { name: 'Chest', title: 'Chest and biceps' },
  { name: 'Legs', title: 'Legs and calves' },
  { name: 'Yoga', title: 'Yoga and abs (rest day)' },
  { name: 'Shoulders', title: 'Shoulders and triceps' },
  { name: 'Back', title: 'Back and rear delts' },
];

// k: 'db' dumbbells (weight is per hand when `each`), 'cable' machine load,
// 'bands' number of bands, none + bw: bodyweight. s: work sets. watch: show the
// Fine / Tight / Sharp check for the lat. type 'time': a timed session.
export const EXERCISES = [
  { id: 'h1incl', day: 1, name: 'Incline DB Press', s: 2, reps: '6-10', k: 'db', each: 1, fail: 'to failure', cue: 'Warm up with 2-3 lighter sets. 3-sec lowering, pause at the chest.' },
  { id: 'h1fly', day: 1, name: 'Bowflex Chest Fly', s: 2, reps: '8-12', k: 'cable', fail: 'to failure', cue: 'Warm up 1-2 sets. Slow stretch, squeeze at the top.' },
  { id: 'h1curl', day: 1, name: 'Incline DB Curl', s: 2, reps: '8-10', k: 'db', each: 1, fail: 'to failure', cue: 'Warm up 1 set. 3-sec lowering, no swinging.' },
  { id: 'h1ham', day: 1, name: 'Hammer Curl', s: 1, reps: '8-10', k: 'db', each: 1, fail: 'to failure', cue: 'One set. Finish with 2-3 partial reps after failure.' },
  { id: 'h1raise', day: 1, name: 'Hanging Leg Raise', s: 2, reps: '10-15', bw: 1, fail: 'to failure', cue: 'Pull your shoulder blades down before every rep. Slow, no swinging. Bent knees are fine.' },

  { id: 'h2bsq', day: 2, name: 'Bulgarian Split Squat', s: 2, reps: '8-10 / leg', k: 'db', each: 1, fail: 'to failure', cue: 'Warm up with bodyweight. Start each set on the weaker leg.' },
  { id: 'h2ext', day: 2, name: 'Leg Extension', s: 2, reps: '8-12', k: 'cable', fail: 'to failure', cue: 'Warm up 1-2 sets. 2-sec pause at the top.' },
  { id: 'h2curl', day: 2, name: 'Leg Curl', s: 2, reps: '8-12', k: 'cable', fail: 'to failure', cue: 'Warm up 1-2 sets. Slow and controlled.' },
  { id: 'h2rdl', day: 2, name: 'Single-Leg DB Romanian Deadlift', s: 2, reps: '8-10 / leg', k: 'db', each: 1, fail: 'to failure', cue: 'Hinge at the hips, flat back. Start each set on the weaker leg.' },
  { id: 'h2calf', day: 2, name: 'Single-Leg Calf Raise', s: 2, reps: '12-15 / leg', bw: 1, fail: 'to failure', cue: '2-sec pause at the top. Hold a DB once it is easy.' },

  { id: 'h3yoga', day: 3, name: 'P90X Yoga X', type: 'time', ph: '90', cue: 'Rest day option. Log the actual time and any poses you modify.' },
  { id: 'h3abr', day: 3, name: 'P90X Ab Ripper X', type: 'time', ph: '15', cue: 'As many full reps as you can. Stop a set when your form breaks down.' },

  { id: 'h4press', day: 4, name: 'Seated DB Shoulder Press', s: 2, reps: '6-10', k: 'db', each: 1, fail: 'to failure', cue: 'Warm up with 2-3 lighter sets. Back against the bench.' },
  { id: 'h4lat', day: 4, name: 'DB Lateral Raise', s: 2, reps: '10-12', k: 'db', each: 1, fail: 'to failure', cue: 'Warm up 1 set. Lead with your pinkies, slow lowering.' },
  { id: 'h4push', day: 4, name: 'Hammer Pushdown', s: 2, reps: '8-12', k: 'cable', fail: 'to failure', cue: 'Warm up 1 set. Elbows pinned to your sides.' },
  { id: 'h4cg', day: 4, name: 'Close-Grip Push-up', s: 1, reps: '10-15', bw: 1, fail: 'to failure', cue: 'One set. Slow lowering.' },
  { id: 'h4raise', day: 4, name: 'Hanging Leg Raise', s: 2, reps: '10-15', bw: 1, fail: 'to failure', cue: 'Pull your shoulder blades down before every rep. Slow, no swinging. Bent knees are fine.' },

  { id: 'h5pull', day: 5, name: 'Pull-ups', s: 2, reps: '6-10', bw: 1, watch: 1, fail: 'stop 1 rep short', cue: 'Neutral grip, 3-sec lowering. Stop 1 rep before failure.' },
  { id: 'h5row', day: 5, name: 'Single-Arm DB Row', s: 2, reps: '8-10', k: 'db', watch: 1, extraRight: 1, fail: 'stop 1 rep short', cue: 'Last set is the extra right-side set. 1-sec pause at the top.' },
  { id: 'h5cable', day: 5, name: 'Bowflex Seated Row', s: 2, reps: '8-12', k: 'bands', watch: 1, fail: 'stop 1 rep short', cue: 'Shoulder blades first, minimal lean.' },
  { id: 'h5rear', day: 5, name: 'Rear Delt Fly', s: 2, reps: '10-12', k: 'db', each: 1, fail: 'to failure', cue: 'Warm up 1 set. Soft elbow bend.' },
];

export const exerciseFor = (id) => EXERCISES.find((x) => x.id === id);
export const exercisesFor = (day) => EXERCISES.filter((x) => x.day === Number(day));

export const sessionId = (date, day) => `${date}_h${day}`;

// Monday = day 1 ... Friday = day 5; weekends fall back to day 1.
export function suggestDay(date) {
  const dow = parseYmd(date).getDay();
  return dow >= 1 && dow <= 5 ? dow : 1;
}

// How many set rows an exercise shows: the plan, or whatever you added or
// removed (cnt), never fewer than one.
export function nPlan(ex) {
  return ex.type === 'time' ? 1 : ex.s + (ex.extraRight ? 1 : 0);
}
export function rowCount(ex, entry) {
  if (entry && typeof entry.cnt === 'number') return Math.max(1, entry.cnt);
  return Math.max(nPlan(ex), (entry && entry.sets && entry.sets.length) || 0);
}

// First number in a rep range ("8-12" -> 8, "10-15" -> 10).
export function repsStart(ex) {
  const n = parseFloat(ex.reps);
  return Number.isFinite(n) ? n : '';
}

const hasData = (e) => !!e && (((e.sets || []).some((x) => x && (x.w || x.r))) || e.min || e.d);

// Most recent earlier session that logged this exercise.
export function lastFor(workouts, exId, beforeDate) {
  let best = null;
  for (const s of workouts) {
    if (s.date >= beforeDate) continue;
    const e = s.ex && s.ex[exId];
    if (hasData(e) && (!best || s.date > best.date)) best = { date: s.date, entry: e };
  }
  return best;
}

// Weight of the last set you logged with a weight: a good starting point.
export function lastWeight(entry) {
  const sets = (entry && entry.sets) || [];
  for (let i = sets.length - 1; i >= 0; i--) if (sets[i] && sets[i].w) return String(sets[i].w);
  return '';
}

function weightUnit(ex, unit) {
  if (ex && ex.k === 'bands') return 'bands';
  return unit + (ex && ex.each ? ' each' : '');
}

// "45 lb each x 10, 10, 12" when the weight never changed, otherwise
// "25 lb x 10 / 45 lb x 12".
export function fmtSets(ex, entry, unit = 'lb') {
  const sets = ((entry && entry.sets) || []).filter((x) => x && (x.w || x.r));
  if (!sets.length) return '';
  const u = weightUnit(ex, unit);
  const ws = [...new Set(sets.filter((x) => x.w).map((x) => String(x.w)))];
  if (ws.length <= 1) return `${ws[0] ? `${ws[0]} ${u} x ` : ''}${sets.map((x) => x.r || '-').join(', ')}`;
  return sets.map((x) => `${x.w ? `${x.w} ${u} x ` : ''}${x.r || '-'}`).join(' / ');
}

export function doneCount(session) {
  let n = 0;
  for (const e of Object.values((session && session.ex) || {})) {
    if (e.d) n++;
    for (const x of e.sets || []) if (x && x.d) n++;
  }
  return n;
}

export function planTotals(day, session) {
  let total = 0;
  let done = 0;
  for (const ex of exercisesFor(day)) {
    const e = session && session.ex && session.ex[ex.id];
    if (ex.type === 'time') {
      total++;
      if (e && e.d) done++;
    } else {
      const n = rowCount(ex, e);
      total += n;
      ((e && e.sets) || []).forEach((x, i) => { if (i < n && x && x.d) done++; });
    }
  }
  return { total, done };
}

export const dayLabel = (session) => {
  if (session.title) return session.title;
  const d = DAYS[(session.day || 1) - 1];
  return `Day ${session.day} ${d ? d.name : ''}`.trim();
};

// Lines for the plain-text summary that gets pasted into a chat.
export function workoutLines(session, unit = 'lb') {
  const out = [];
  const head = [dayLabel(session)];
  if (session.sleep) head.push(`sleep ${session.sleep} h`);
  out.push(`- Workout: ${head.join(', ')}`);
  for (const [id, e] of Object.entries(session.ex || {})) {
    const ex = exerciseFor(id) || { k: e.k, each: e.each };
    const name = (exerciseFor(id) && exerciseFor(id).name) || e.name || id;
    const body = e.min || e.d && !((e.sets || []).length)
      ? `${e.min ? `${e.min} min` : ''}${e.d ? ' (done)' : ''}`.trim()
      : fmtSets(ex, e, unit);
    if (!body && !e.note && !e.lat) continue;
    let line = `  - ${name}: ${body || '-'}`;
    if (e.lat) line += ` [lat: ${e.lat}]`;
    if (e.note) line += ` (${e.note})`;
    out.push(line);
  }
  if (session.note) out.push(`  - Notes: ${session.note}`);
  return out;
}

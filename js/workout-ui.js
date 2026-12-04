// Workouts tab: log sets for the Hard Sets program. It keeps its own small
// bit of screen state and updates single cards in place while you type, so the
// keyboard never closes mid-set.

import * as store from './store.js';
import {
  PROGRAM, HINT, DAYS, exercisesFor, exerciseFor, sessionId, suggestDay, nPlan, rowCount,
  repsStart, lastFor, lastWeight, fmtSets, doneCount, planTotals, dayLabel,
} from './workouts.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = document) => root.querySelector(sel);
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

const wk = { date: '', day: 0, view: 'log', legacyId: '', rm: '' };
let deps = null;

export function initWorkouts(d) {
  deps = d;
  wk.date = d.today();
  wk.day = suggestDay(wk.date);
}

const unit = () => store.get().settings.weightUnit || 'lb';
const all = () => store.get().workouts;
const find = (id) => all().find((x) => x.id === id);
const current = () => find(sessionId(wk.date, wk.day));

// Saved only on the first edit, so just opening a day writes nothing.
function edit(fn) {
  const id = sessionId(wk.date, wk.day);
  const s = find(id) || { id, date: wk.date, day: wk.day, prog: 'h', sleep: '', note: '', ex: {}, updatedAt: 0 };
  fn(s);
  s.updatedAt = Date.now();
  store.upsert('workouts', s);
  return find(id);
}

function entryOf(s, ex) {
  return s.ex[ex.id] || (s.ex[ex.id] = { name: ex.name, sets: [], min: '', d: false, note: '', lat: '' });
}
function fill(e, i) {
  for (let k = 0; k <= i; k++) if (!e.sets[k]) e.sets[k] = { w: '', r: '', d: false };
}

function pickDay(date) {
  const found = all().filter((x) => x.date === date && x.prog === 'h').sort((a, b) => b.updatedAt - a.updatedAt)[0];
  return found ? found.day : suggestDay(date);
}

// ---------- views ----------

function cardHTML(ex) {
  const s = current();
  const e = (s && s.ex[ex.id]) || {};
  const last = lastFor(all(), ex.id, wk.date);
  const lastLine = last
    ? `<p class="wk-last">Last time, ${esc(deps.prettyDate(last.date))}: <b>${esc(ex.type === 'time' ? (last.entry.min ? `${last.entry.min} min` : 'done') : fmtSets(ex, last.entry, unit()))}</b></p>`
    : '';
  const head = `<h3>${esc(ex.name)}</h3>`;

  if (ex.type === 'time') {
    return `<section class="card wk-ex" data-ex="${ex.id}">${head}<p class="wk-cue">${esc(ex.cue)}</p>${lastLine}
      <div class="wk-set wk-time"><label class="wk-f"><span class="wk-sr">Minutes</span><input data-wf="min" inputmode="numeric" autocomplete="off" value="${esc(e.min || '')}" placeholder="${ex.ph}"><span class="wk-u">min</span></label>
      <button class="wk-chk" data-wa="tchk" aria-pressed="${!!e.d}" aria-label="Mark ${esc(ex.name)} done">${CHECK}</button></div>
      <div class="wk-row"><input class="wk-note" data-wf="note" autocomplete="off" placeholder="Note" value="${esc(e.note || '')}" aria-label="Note"></div></section>`;
  }

  const planned = nPlan(ex);
  const n = rowCount(ex, e);
  const wph = lastWeight(last && last.entry);
  const rph = repsStart(ex);
  const wu = ex.k === 'bands' ? 'bands' : unit();
  let h = `<section class="card wk-ex" data-ex="${ex.id}">${head}
    <div class="wk-tgt"><span class="wk-sets">${planned} x ${esc(ex.reps)}</span><span class="wk-fail">${esc(ex.fail)}</span>${ex.each ? '<span class="wk-each">weight per hand</span>' : ''}</div>
    <p class="wk-cue">${esc(ex.cue)}</p>${lastLine}`;
  if (ex.watch) {
    h += `<div class="wk-lat" role="group" aria-label="How the lat felt"><span>Lat</span>${['Fine', 'Tight', 'Sharp'].map((v) => `<button class="${v.toLowerCase()}" data-wa="lat" data-v="${v}" aria-pressed="${e.lat === v}">${v}</button>`).join('')}</div>`;
    if (e.lat === 'Sharp') h += '<p class="wk-alert">Sharp pinch: stop this exercise and skip the rest of the pulling work today.</p>';
  }
  for (let i = 0; i < n; i++) {
    const st = (e.sets && e.sets[i]) || {};
    const lab = ex.extraRight && i === planned - 1 ? 'R' : i + 1;
    h += `<div class="wk-set${ex.bw ? ' wk-bw' : ''}${st.d ? ' done' : ''}" data-i="${i}"><span class="wk-n">${lab}</span>`;
    if (!ex.bw) h += `<label class="wk-f"><span class="wk-sr">Set ${i + 1} weight</span><input data-wf="w" inputmode="decimal" autocomplete="off" value="${esc(st.w || '')}" placeholder="${esc(wph)}"><span class="wk-u">${esc(wu)}</span></label>`;
    h += `<label class="wk-f"><span class="wk-sr">Set ${i + 1} reps</span><input data-wf="r" inputmode="numeric" autocomplete="off" value="${esc(st.r || '')}" placeholder="${esc(rph)}"><span class="wk-u">reps</span></label>`;
    h += `<button class="wk-chk" data-wa="chk" aria-pressed="${!!st.d}" aria-label="Mark set ${i + 1} done">${CHECK}</button></div>`;
  }
  h += `<div class="wk-row"><input class="wk-note" data-wf="note" autocomplete="off" placeholder="Note" value="${esc(e.note || '')}" aria-label="Note">
    <button class="wk-btn" data-wa="del" aria-label="Remove last set">- Set</button><button class="wk-btn" data-wa="add">+ Set</button></div></section>`;
  return h;
}

function logView() {
  const s = current() || {};
  const t = deps.today();
  const dayTabs = DAYS.map((d, i) => `<button role="tab" data-wa="tab" data-d="${i + 1}" aria-selected="${wk.day === i + 1}"><b>${i + 1}</b><small>${esc(d.name)}</small></button>`).join('');
  return `
    <div class="datenav">
      <button class="ghost" data-wa="date" data-n="-1" aria-label="Previous day">‹</button>
      <button class="ghost date-label" data-wa="date" data-n="0">${esc(deps.prettyDate(wk.date))}</button>
      <button class="ghost" data-wa="date" data-n="1" aria-label="Next day"${wk.date >= t ? ' disabled' : ''}>›</button>
    </div>
    <div class="seg wk-views"><button class="active" data-wa="view" data-v="log">Log</button><button data-wa="view" data-v="history">History</button></div>
    <div class="wk-tabs" role="tablist" aria-label="Workout day">${dayTabs}</div>
    <div class="wk-prog"><span id="wk-ptxt"></span><div class="wk-track"><div id="wk-pfill"></div></div></div>
    <p class="muted small wk-hint">${esc(PROGRAM)}: ${esc(HINT)}</p>
    ${deps.checkinCard(wk.date)}
    <section class="card wk-sleep"><label for="wk-sleep">Sleep last night (hours)</label>
      <input id="wk-sleep" data-wf="sleep" inputmode="decimal" autocomplete="off" value="${esc(s.sleep || '')}" placeholder="7"></section>
    <h2>Day ${wk.day}: ${esc(DAYS[wk.day - 1].title)}</h2>
    ${exercisesFor(wk.day).map(cardHTML).join('')}
    <section class="card"><label for="wk-snote">Session notes</label>
      <textarea id="wk-snote" data-wf="snote" rows="3" placeholder="How did it feel? Anything to change next time?">${esc(s.note || '')}</textarea></section>
    <div class="actions"><button class="primary" data-action="summary">Copy summary for Claude</button></div>
    <p class="muted small center">The summary includes these workouts along with your check-ins and doses.</p>`;
}

function historyView() {
  const list = [...all()].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.day - a.day));
  let h = `<div class="seg wk-views"><button data-wa="view" data-v="log">Log</button><button class="active" data-wa="view" data-v="history">History</button></div>`;
  if (!list.length) return `${h}<p class="empty">No workouts logged yet. Your sessions will show up here.</p>`;
  h += list.map((s) => {
    const meta = [`${doneCount(s)} sets done`, s.sleep ? `${s.sleep} h sleep` : ''].filter(Boolean).join(' · ');
    return `<div class="wk-hrow"><button class="card as-btn wk-open" data-wa="open" data-id="${esc(s.id)}"><span class="strong">${esc(deps.prettyDate(s.date))}</span>
      <span class="muted small">${esc(dayLabel(s))}</span><span class="muted small">${esc(meta)}</span></button>
      <button class="wk-rm" data-wa="rm" data-id="${esc(s.id)}">${wk.rm === s.id ? 'Tap again' : 'Remove'}</button></div>`;
  }).join('');
  return h;
}

// Sessions logged before this tab existed: shown as they were saved.
function legacyView() {
  const s = find(wk.legacyId);
  if (!s) { wk.view = 'history'; return historyView(); }
  const cards = Object.entries(s.ex || {}).map(([id, e]) => {
    const ex = exerciseFor(id) || { k: e.k, each: e.each };
    const body = e.min ? `${e.min} min` : fmtSets(ex, e, unit());
    if (!body && !e.note) return '';
    return `<div class="card"><div class="strong">${esc(e.name || id)}</div><div>${esc(body || (e.d ? 'Done' : ''))}</div>${e.note ? `<div class="muted small">${esc(e.note)}</div>` : ''}</div>`;
  }).join('');
  return `<div class="seg wk-views"><button data-wa="view" data-v="history">‹ History</button></div>
    <h2>${esc(deps.prettyDate(s.date))} · ${esc(dayLabel(s))}</h2>
    ${s.sleep ? `<p class="muted small">Sleep ${esc(s.sleep)} h</p>` : ''}${cards}
    ${s.note ? `<div class="card"><div class="muted small">Session notes</div>${esc(s.note)}</div>` : ''}`;
}

export function viewWorkouts() {
  if (wk.view === 'history') return historyView();
  if (wk.view === 'legacy') return legacyView();
  return logView();
}

export function afterRender() {
  if (wk.view === 'log') updateProgress();
}

function updateProgress() {
  const { total, done } = planTotals(wk.day, current());
  const txt = $('#wk-ptxt');
  if (!txt) return;
  txt.textContent = `${done} / ${total} done`;
  $('#wk-pfill').style.width = `${total ? (done / total) * 100 : 0}%`;
}

// ---------- rest timer ----------

let restAt = 0;
let restTimer = null;
function restPill() {
  let el = $('#wk-rest');
  if (!el) {
    el = document.createElement('button');
    el.id = 'wk-rest';
    el.className = 'wk-rest';
    el.setAttribute('aria-label', 'Rest timer. Tap to dismiss');
    el.addEventListener('click', stopRest);
    document.body.appendChild(el);
  }
  return el;
}
function tickRest() {
  const sec = Math.floor((Date.now() - restAt) / 1000);
  if (sec > 900) return stopRest();
  restPill().textContent = `Rest ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  restPill().hidden = false;
}
function startRest() {
  restAt = Date.now();
  tickRest();
  if (!restTimer) restTimer = setInterval(tickRest, 1000);
}
export function stopRest() {
  clearInterval(restTimer);
  restTimer = null;
  const el = $('#wk-rest');
  if (el) el.hidden = true;
}

// ---------- events ----------

function replaceCard(card, ex) {
  card.outerHTML = cardHTML(ex);
  updateProgress();
}

document.addEventListener('input', (ev) => {
  const t = ev.target;
  const f = t.dataset && t.dataset.wf;
  if (!f || !deps) return;
  if (f === 'sleep') return void edit((s) => { s.sleep = t.value; });
  if (f === 'snote') return void edit((s) => { s.note = t.value; });
  const card = t.closest('[data-ex]');
  const ex = card && exerciseFor(card.dataset.ex);
  if (!ex) return;
  edit((s) => {
    const e = entryOf(s, ex);
    if (f === 'w' || f === 'r') {
      const i = Number(t.closest('.wk-set').dataset.i);
      fill(e, i);
      e.sets[i][f] = t.value;
    } else if (f === 'min') e.min = t.value;
    else if (f === 'note') e.note = t.value;
  });
});

document.addEventListener('click', (ev) => {
  const t = ev.target.closest('[data-wa]');
  if (!t || !deps) return;
  const a = t.dataset.wa;

  if (a === 'tab') { wk.day = Number(t.dataset.d); return deps.rerender(); }
  if (a === 'date') {
    const n = Number(t.dataset.n);
    wk.date = n === 0 ? deps.today() : deps.addDays(wk.date, n);
    if (wk.date > deps.today()) wk.date = deps.today();
    wk.day = pickDay(wk.date);
    return deps.rerender();
  }
  if (a === 'view') { wk.view = t.dataset.v; wk.rm = ''; return deps.rerender(); }
  if (a === 'open') {
    const s = find(t.dataset.id);
    if (!s) return;
    if (s.prog === 'h') { wk.date = s.date; wk.day = s.day; wk.view = 'log'; } else { wk.legacyId = s.id; wk.view = 'legacy'; }
    deps.rerender();
    return window.scrollTo(0, 0);
  }
  if (a === 'rm') {
    const id = t.dataset.id;
    if (wk.rm === id) { wk.rm = ''; store.remove('workouts', id); return deps.rerender(); }
    wk.rm = id;
    deps.rerender();
    return void setTimeout(() => { if (wk.rm === id) { wk.rm = ''; if (wk.view === 'history') deps.rerender(); } }, 3000);
  }

  const card = t.closest('[data-ex]');
  const ex = card && exerciseFor(card.dataset.ex);
  if (!ex) return;

  if (a === 'chk') {
    const row = t.closest('.wk-set');
    const i = Number(row.dataset.i);
    const wasDone = row.classList.contains('done');
    const wi = row.querySelector('[data-wf="w"]');
    const ri = row.querySelector('[data-wf="r"]');
    edit((s) => {
      const e = entryOf(s, ex);
      fill(e, i);
      const st = e.sets[i];
      if (!wasDone) {
        if (wi && !wi.value && wi.placeholder) { wi.value = wi.placeholder; st.w = wi.value; }
        if (ri && !ri.value && ri.placeholder) { ri.value = ri.placeholder; st.r = ri.value; }
        st.d = true;
      } else st.d = false;
    });
    row.classList.toggle('done', !wasDone);
    t.setAttribute('aria-pressed', String(!wasDone));
    if (!wasDone) startRest();
    return updateProgress();
  }
  if (a === 'tchk') {
    const on = t.getAttribute('aria-pressed') !== 'true';
    edit((s) => { entryOf(s, ex).d = on; });
    t.setAttribute('aria-pressed', String(on));
    return updateProgress();
  }
  if (a === 'add' || a === 'del') {
    const n = rowCount(ex, current() && current().ex[ex.id]);
    if (a === 'del' && n <= 1) return;
    edit((s) => {
      const e = entryOf(s, ex);
      const next = a === 'add' ? n + 1 : n - 1;
      if (e.sets.length > next) e.sets.length = next;
      e.cnt = next;
    });
    return replaceCard(card, ex);
  }
  if (a === 'lat') {
    edit((s) => { const e = entryOf(s, ex); e.lat = e.lat === t.dataset.v ? '' : t.dataset.v; });
    return replaceCard(card, ex);
  }
});

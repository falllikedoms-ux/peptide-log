// Turns a doses CSV (from "Export doses CSV" in Peptide Log or Dialed-In)
// back into compounds and doses, so a CSV can rebuild a lost compound list.
// Pure functions: no storage access.

const CATEGORIES = ['peptide', 'hormone', 'sarm', 'amino', 'other'];

// RFC 4180-ish CSV: quoted fields, doubled quotes, commas and newlines inside quotes.
export function parseCsv(text = '') {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const s = String(text).replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && s[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((x) => x !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((x) => x !== '')) rows.push(row);
  return rows;
}

export const looksLikeDoseCsv = (text = '') => {
  const body = String(text).replace(/^﻿/, '').trimStart();
  if (body.startsWith('{') || body.startsWith('[')) return false; // JSON, even on one line
  const first = body.split(/\r?\n/, 1)[0].toLowerCase();
  return first.includes('compound') && first.includes('date');
};

// existing: compounds already on the device (matched by name, case-insensitive).
// Returns { compounds: [new ones], doses: [...] }.
export function csvToRecords(text, existing = [], makeId = () => Math.random().toString(36).slice(2)) {
  const rows = parseCsv(text);
  if (!rows.length) return { compounds: [], doses: [] };
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name) => head.indexOf(name);
  const idx = {
    date: col('date'), time: col('time'), compound: col('compound'), type: col('type'),
    amount: col('amount'), unit: col('unit'), units: col('syringe_units'), route: col('route'),
    site: col('site'), reaction: col('reaction'), notes: col('notes'),
  };
  if (idx.compound < 0) throw new Error('That CSV has no "compound" column.');
  const get = (r, k) => (idx[k] >= 0 ? (r[idx[k]] ?? '').trim() : '');

  const byName = new Map(existing.map((c) => [String(c.name).trim().toLowerCase(), c]));
  const created = [];
  const doses = [];
  // Rows are oldest first, so the last row seen per compound sets its defaults.
  for (const r of rows.slice(1)) {
    const name = get(r, 'compound');
    if (!name) continue;
    const key = name.toLowerCase();
    const amount = get(r, 'amount') === '' ? '' : Number(get(r, 'amount'));
    const unit = get(r, 'unit') || 'mcg';
    const route = get(r, 'route');
    let c = byName.get(key);
    if (!c) {
      const type = get(r, 'type').toLowerCase();
      c = { id: makeId(), name, category: CATEGORIES.includes(type) ? type : 'other', defaultDose: amount, defaultUnit: unit, route: route || 'SubQ', notes: '' };
      byName.set(key, c);
      created.push(c);
    } else if (created.includes(c)) {
      Object.assign(c, { defaultDose: amount, defaultUnit: unit, route: route || c.route });
    }
    const date = get(r, 'date');
    if (!date) continue;
    const units = get(r, 'units');
    doses.push({
      id: `csv-${c.id}-${date}-${get(r, 'time')}-${amount}${unit}`,
      compoundId: c.id, vialId: '', protocolId: '', date, time: get(r, 'time'), amount, unit,
      ...(units !== '' && Number.isFinite(Number(units)) ? { units: Number(units) } : {}),
      route, site: get(r, 'site'), reaction: get(r, 'reaction') || 'none', notes: get(r, 'notes'),
    });
  }
  return { compounds: created, doses };
}

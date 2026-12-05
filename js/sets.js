// Per-set logging: velden per set -> dezelfde tekst als vroeger in `Actual`. Pure logica, geen DOM.
// Uitvoerformaten blijven leesbaar voor bestaande code: "125 kg × 3", "25", "20 m - 25 m - 15 m".

const num = (s) => parseFloat(String(s ?? '').replace(',', '.'));
const REPS_ONLY = /max unbroken|pull-?ups?|chest-to-bar|\bc2b\b|muscle-?ups?|\bhspu\b|toes-to-bar|\bt2b\b|\bdips?\b|push-?ups?|\brmu\b|\bbmu\b/;
const LIFT = /squat|press|deadlift|clean|snatch|jerk|thruster|bench|lunge|hip thrust|carry|\brdl\b|\brow\b.*\bkg\b/;

/** 'kgreps' | 'reps' | 'dist' | 'emom' of null (enkel vrije tekst). `kind` = Sh.pieceKind(it). */
export function setKind(it, kind) {
  if (kind === 'warmup' || kind === 'mobility' || kind === 'cardio') return null;
  const n = `${it.piece} ${it.benchmark || ''}`.toLowerCase();
  const p = String(it.prescribed || '').toLowerCase();
  if (/handstand walk|hs walk|\bhsw\b|afstand/.test(n)) return 'dist';
  if (kind === 'wod') return /\be\d?mom\b/.test(p) && /kg/.test(p) && !/amrap|for time/.test(p) ? 'emom' : null;
  if (/weighted|extra last/.test(n)) return 'kgreps';
  if (REPS_ONLY.test(n) && !/\bkg\b/.test(p)) return 'reps';
  if (LIFT.test(n) || /\bkg\b|\b\d\s?rm\b/.test(p)) return 'kgreps';
  return null;
}

const emptyRow = (kind) => (kind === 'emom' ? { n: '', reps: '', kg: '' } : { reps: '', kg: '', dist: '' });

/** Voorinvulling uit het voorschrift. `target` = kg uit een %-voorschrift (optioneel). */
export function prefill(it, kind, target = null) {
  const p = String(it.prescribed || '');
  const kgTxt = (m) => (m ? String(m[1]).replace('.', ',') : target != null ? String(target).replace('.', ',') : '');
  const kgM = /@\s*(\d+(?:[.,]\d+)?)\s*kg/i.exec(p);
  if (kind === 'dist') {
    const m = /(\d+)\s*pogingen/i.exec(p), n = m ? Math.min(8, +m[1]) : 1;
    return Array.from({ length: n }, () => emptyRow(kind));
  }
  if (kind === 'emom') {
    const tot = /e(\d?)mom\s*(\d+)/i.exec(p);
    const step = tot && tot[1] ? +tot[1] : 1;
    const intervals = tot ? Math.max(1, Math.round(+tot[2] / step)) : '';
    const rep = /:\s*(\d+)\s/.exec(p);
    return [{ n: intervals ? String(intervals) : '', reps: rep ? rep[1] : '', kg: kgTxt(kgM) }];
  }
  if (/\b(ramp|build|opbouw|tough)\b/i.test(`${p} ${it.piece}`)) return [emptyRow(kind)];
  if (kind === 'kgreps') {
    const pairs = [...p.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:kg)?\s*[x×]\s*(\d+)/gi)].filter((m) => num(m[1]) >= 20);
    if (pairs.length >= 2) return pairs.slice(0, 10).map((m) => ({ ...emptyRow(kind), kg: m[1].replace('.', ','), reps: m[2] }));
  }
  const sr = /(?:^|[^\d])(\d{1,2})\s*[x×]\s*(\d{1,2})\b/.exec(p);
  if (sr && +sr[1] <= 10) return Array.from({ length: +sr[1] }, () => ({ ...emptyRow(kind), reps: sr[2], kg: kind === 'kgreps' ? kgTxt(kgM) : '' }));
  return [emptyRow(kind)];
}

export const hasContent = (rows) => (rows || []).some((r) => String(r.reps || '').trim() || String(r.kg || '').trim() || String(r.dist || '').trim() || String(r.n || '').trim());

/** Rijen -> tekst voor `Actual`. */
export function serialize(rows, kind) {
  const out = [];
  for (const r of rows || []) {
    const kg = String(r.kg ?? '').trim(), reps = String(r.reps ?? '').trim(), dist = String(r.dist ?? '').trim(), n = String(r.n ?? '').trim();
    if (kind === 'dist') { if (dist) out.push(`${dist} m`); }
    else if (kind === 'reps') { if (reps) out.push(reps); }
    else if (kind === 'emom') { if (reps || kg) out.push(`${n ? `${n} intervallen: ` : ''}${reps ? `${reps} reps` : ''}${reps && kg ? ' @ ' : ''}${kg ? `${kg} kg` : ''}`); }
    else if (kg && reps) out.push(`${kg} kg × ${reps}`);
    else if (kg) out.push(`${kg} kg`);
    else if (reps) out.push(`${reps} reps`);
  }
  return kind === 'dist' || kind === 'reps' ? out.join(' - ') : out.join(', ');
}

/** Eén set toevoegen: kopie van de laatste (kg blijft, handig bij herhalen). */
export const addRow = (rows, kind) => [...rows, rows.length ? { ...rows[rows.length - 1], ...(kind === 'dist' ? { dist: '' } : {}) } : emptyRow(kind)];

export const LABELS = { kgreps: 'Per set: kg en reps', reps: 'Per set: reps', dist: 'Per poging: afstand (m)', emom: 'Per interval: reps en kg' };

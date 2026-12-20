// Logica pura (niente DOM, niente rete): azioni, statistiche, punteggi. La usa index.html e la prova test.js.
// i = icona del pulsante
const ACTIONS = [
  { k: 'pt2', l: 'Tiro da 2', s: '2P', pts: 2, c: 'tiro', i: '2️⃣' },   // { ok: false } = sbagliato
  { k: 'pt3', l: 'Tiro da 3', s: '3P', pts: 3, c: 'tiro', i: '3️⃣' },
  { k: 'tl', l: 'Tiri liberi', s: 'TL', c: 'tiro', i: '🎯' },          // { m: segnati, n: tentati }
  { k: 'ast', l: 'Assist', s: 'AST', c: 'good', i: '🤝' },
  { k: 'rd', l: 'Rimbalzo difensivo', s: 'RD', c: 'good', i: '🛡️' },
  { k: 'ro', l: 'Rimbalzo offensivo', s: 'RO', c: 'good', i: '🔁' },
  { k: 'rec', l: 'Palla rubata', s: 'RUB', c: 'good', i: '🦹' },
  { k: 'stp', l: 'Stoppata', s: 'STP', c: 'good', i: '✋' },
  { k: 'pp', l: 'Palla persa', s: 'PP', c: 'bad', i: '🚫' },
  { k: 'fp', l: 'Fallo personale', s: 'FP', c: 'bad', i: '💥' },
  { k: 'fs', l: 'Fallo subito', s: 'FS', c: 'good', i: '🤕' },
  { k: 'ft', l: 'Fallo tecnico', s: 'FT', c: 'bad', i: '⚠️' },
];
const ACT = new Map(ACTIONS.map(a => [a.k, a]));
const AVV = 'avv'; // canestro degli avversari: { a: 'avv', n: 1|2|3 }

const uid = (n = 12) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => (b % 36).toString(36)).join('');

// "Mario Bianchi" -> "Mario B.": online solo nome e iniziale del cognome
function shortName(n) {
  const w = String(n).trim().split(/\s+/);
  return w.length > 1 ? `${w[0]} ${w[w.length - 1][0].toUpperCase()}.` : w[0];
}

// Tiri liberi: m segnati su n tentati (1-3). Le azioni registrate prima valgono 1 su 1.
const ftN = e => ([1, 2, 3].includes(e.n) ? e.n : 1);
const ftM = e => (Number.isInteger(e.m) && e.m >= 0 && e.m <= ftN(e) ? e.m : ftN(e));
// Tiri da 2 e da 3: le azioni registrate prima (senza ok) erano solo canestri fatti.
const made = e => e.ok !== false;
const SHOTS = { pt2: 'pt2a', pt3: 'pt3a', tl: 'tla' }; // segnati -> tentati
const evPoints = e => (e.a === 'tl' ? ftM(e) : made(e) ? ACT.get(e.a)?.pts || 0 : 0);
const evLabel = e => (e.a === 'tl' ? `Tiri liberi ${ftM(e)} su ${ftN(e)}`
  : SHOTS[e.a] ? `${made(e) ? 'Canestro' : 'Sbagliato'} da ${ACT.get(e.a).pts}` : ACT.get(e.a)?.l || '');
const pct = (l, k = 'tl') => (l[SHOTS[k]] ? Math.round((100 * l[k]) / l[SHOTS[k]]) + '%' : '–');

function emptyLine() {
  const l = { pts: 0, pt2a: 0, pt3a: 0, tla: 0 };
  ACTIONS.forEach(a => (l[a.k] = 0));
  return l;
}

// Somma un'azione alla riga statistica
function addEv(l, e) {
  if (e.a === 'tl') { l.tl += ftM(e); l.tla += ftN(e); }
  else if (SHOTS[e.a]) { l[SHOTS[e.a]]++; if (made(e)) l[e.a]++; }
  else l[e.a]++;
  l.pts += evPoints(e);
}

// I dati arrivano dal servizio online, dove chiunque abbia il link può scrivere: si contano solo azioni note.
const evs = game => (Array.isArray(game?.events) ? game.events.filter(e => e && typeof e === 'object') : []);

// { idGiocatore: riga statistica } per una partita
function gameStats(game) {
  const m = {};
  for (const e of evs(game)) {
    const a = ACT.get(e.a);
    if (!a || typeof e.p !== 'string') continue;
    addEv((m[e.p] ||= emptyLine()), e);
  }
  return m;
}

// Punteggio totale e per quarto: { noi, avv, quarti: [{ q, noi, avv }] }
function score(game) {
  const qs = new Map();
  const r = { noi: 0, avv: 0 };
  for (const e of evs(game)) {
    const n = e.a === AVV ? ([1, 2, 3].includes(e.n) ? e.n : 0) : evPoints(e);
    if (!n) continue;
    const side = e.a === AVV ? 'avv' : 'noi';
    const q = Number.isInteger(e.q) && e.q > 0 ? e.q : 1;
    if (!qs.has(q)) qs.set(q, { q, noi: 0, avv: 0 });
    qs.get(q)[side] += n;
    r[side] += n;
  }
  r.quarti = [...qs.values()].sort((a, b) => a.q - b.q);
  return r;
}

const quarterName = q => (q <= 4 ? `${q}° quarto` : `${q - 4}° supplementare`);

const qOf = e => (Number.isInteger(e.q) && e.q > 0 ? e.q : 1);

// Squadra quarto per quarto: [{ q, noi, avv, line }] con line = somma delle azioni di tutti i giocatori
function quarterStats(game) {
  const m = new Map();
  const get = q => m.get(q) || (m.set(q, { q, noi: 0, avv: 0, line: emptyLine() }), m.get(q));
  for (const e of evs(game)) {
    if (e.a === AVV) { if ([1, 2, 3].includes(e.n)) get(qOf(e)).avv += e.n; continue; }
    if (!ACT.has(e.a) || typeof e.p !== 'string') continue;
    const r = get(qOf(e));
    r.noi += evPoints(e);
    addEv(r.line, e);
  }
  return [...m.values()].sort((a, b) => a.q - b.q);
}

// Stagione quarto per quarto: medie di punti fatti e subiti sulle partite in cui quel quarto è stato registrato
function seasonQuarters(games) {
  const m = new Map();
  for (const g of games) for (const r of quarterStats(g)) {
    const t = m.get(r.q) || { q: r.q, n: 0, noi: 0, avv: 0 };
    t.n++; t.noi += r.noi; t.avv += r.avv;
    m.set(r.q, t);
  }
  return [...m.values()].sort((a, b) => a.q - b.q);
}

// Totali di stagione per giocatore, nell'ordine della squadra.
function seasonStats(games, players) {
  const rows = new Map(players.map(p => [p.id, { p, gp: 0, line: emptyLine() }]));
  for (const g of games) {
    const st = gameStats(g);
    for (const id in st) {
      const row = rows.get(id);
      // shortcut: conta "partite giocate" solo se ha almeno un'azione registrata; se servono i convocati, aggiungerli alla partita
      if (!row) continue;
      row.gp++;
      for (const f in st[id]) row.line[f] += st[id][f];
    }
  }
  return [...rows.values()].filter(r => r.gp);
}

// Correzione dal tabellino: il valore di un giocatore diventa n (per i tiri: n segnati su att tentati).
// Restituisce le azioni da togliere (le più recenti) e quelle da aggiungere. Per le altre azioni att non conta.
function fixEvents(game, p, k, n, att = n) {
  const mine = evs(game).filter(e => e.p === p && e.a === k).sort((x, y) => (x.t || 0) - (y.t || 0));
  const adj = (list, want, ev) => (list.length > want ? { del: list.slice(want), add: [] } : { del: [], add: Array(want - list.length).fill(ev) });
  if (k === 'tl') {
    const l = gameStats({ events: mine })[p] || emptyLine();
    if (l.tl === n && l.tla === att) return { del: [], add: [] };
    // shortcut: i liberi corretti diventano tiri singoli nel quarto dell'ultimo registrato; se serve il quarto giusto, correggere dall'elenco delle azioni
    const q = mine.at(-1)?.q;
    const one = m => (q ? { p, a: k, m, n: 1, q } : { p, a: k, m, n: 1 });
    return { del: mine, add: [...Array(n).fill(one(1)), ...Array(att - n).fill(one(0))] };
  }
  if (!SHOTS[k]) return adj(mine, n, { p, a: k });
  const a = adj(mine.filter(made), n, { p, a: k, ok: true }), b = adj(mine.filter(e => !made(e)), att - n, { p, a: k, ok: false });
  return { del: [...a.del, ...b.del], add: [...a.add, ...b.add] };
}
// Tabella per Excel / Fogli Google: una riga per giocatore per partita. Separatore ; (Excel italiano).
const CSV_COLS = [['2P segnati', 'pt2'], ['2P tentati', 'pt2a'], ['3P segnati', 'pt3'], ['3P tentati', 'pt3a'], ['TL segnati', 'tl'], ['TL tentati', 'tla'], ['Assist', 'ast'], ['Rimbalzi difensivi', 'rd'],
  ['Rimbalzi offensivi', 'ro'], ['Rubate', 'rec'], ['Stoppate', 'stp'], ['Palle perse', 'pp'], ['Falli personali', 'fp'], ['Falli subiti', 'fs'], ['Falli tecnici', 'ft']];
function csvCell(v) {
  let t = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; // un nome come =FORMULA() non deve diventare una formula in Excel
  return /[;"\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
}
function toCSV(games, players) {
  const rows = [['Data', 'Avversario', 'Punti noi', 'Punti avversari', 'Numero', 'Giocatore', 'Punti', ...CSV_COLS.map(c => c[0])]];
  const byId = new Map(players.map(p => [p.id, p]));
  for (const g of [...games].sort((a, b) => String(a.date).localeCompare(String(b.date)))) {
    const st = gameStats(g), sc = score(g);
    for (const p of players) {
      const l = st[p.id];
      if (l) rows.push([g.date, g.opp, sc.noi, sc.avv, p.num, p.name, l.pts, ...CSV_COLS.map(c => l[c[1]])]);
    }
    for (const id in st) if (!byId.has(id)) rows.push([g.date, g.opp, sc.noi, sc.avv, '', '?', st[id].pts, ...CSV_COLS.map(c => st[id][c[1]])]);
  }
  return '\ufeff' + rows.map(r => r.map(csvCell).join(';')).join('\r\n'); // \ufeff: Excel riconosce le lettere accentate
}

if (typeof module !== 'undefined') {
  module.exports = { fixEvents, SHOTS, quarterStats, seasonQuarters, toCSV, ACTIONS, ACT, AVV, uid, evLabel, pct, shortName, emptyLine, gameStats, score, quarterName, seasonStats };
}

// Prova della logica: node test.js
const assert = require('assert');
globalThis.crypto ??= require('crypto').webcrypto;
const L = require('./logic.js');

const g1 = { events: [
  { p: 'a', a: 'pt2', q: 1 }, { p: 'a', a: 'pt3', q: 1 }, { p: 'a', a: 'tl', q: 2 }, { p: 'b', a: 'ast', q: 2 }, { p: 'a', a: 'fp', q: 2 },
  { a: 'avv', n: 2, q: 1 }, { a: 'avv', n: 3, q: 2 }, { a: 'avv', n: 99, q: 2 },        // +99 non valido: ignorato
  { p: 'a', a: 'constructor' }, { p: 'a', a: '__proto__' }, null, 'x',                   // dati sporchi dal servizio online
] };
const s = L.gameStats(g1);
assert.strictEqual(s.a.pts, 6);
assert.strictEqual(s.a.fp, 1);
assert.strictEqual(s.b.pts, 0);
assert.deepStrictEqual(L.score(g1), { noi: 6, avv: 5, quarti: [{ q: 1, noi: 5, avv: 2 }, { q: 2, noi: 1, avv: 3 }] });
assert.deepStrictEqual(L.score({}), { noi: 0, avv: 0, quarti: [] });

const players = [{ id: 'b', name: 'Marco B.' }, { id: 'a', name: 'Luca R.' }, { id: 'c', name: 'Mai in campo' }];
const g2 = { events: [{ p: 'a', a: 'pt2' }, { p: 'zz', a: 'pt2' }] };
const season = L.seasonStats([g1, g2], players);
assert.deepStrictEqual(season.map(r => [r.p.id, r.gp, r.line.pts]), [['b', 1, 0], ['a', 2, 8]]); // ordine della squadra

assert.strictEqual(L.shortName('Mario Bianchi'), 'Mario B.');
assert.strictEqual(L.shortName(' Gian  Maria Verdi '), 'Gian V.');
assert.strictEqual(L.shortName('Federico'), 'Federico');
assert.strictEqual(L.quarterName(2), '2° quarto');
assert.strictEqual(L.quarterName(5), '1° supplementare');
assert.strictEqual(L.uid(20).length, 20);
console.log('ok');

// tiri liberi: segnati su tentati, i vecchi senza m/n valgono 1 su 1
const ft = L.gameStats({ events: [{ p: 'a', a: 'tl', m: 1, n: 2 }, { p: 'a', a: 'tl', m: 2, n: 2 }, { p: 'a', a: 'tl' }, { p: 'a', a: 'tl', m: 5, n: 2 }] }).a;
assert.deepStrictEqual([ft.tl, ft.tla, ft.pts], [6, 7, 6]); // m=5 su 2 non valido: conta 2 su 2
assert.strictEqual(L.pct(ft), '86%');
assert.strictEqual(L.score({ events: [{ p: 'a', a: 'tl', m: 0, n: 2 }] }).noi, 0);
assert.strictEqual(L.evLabel({ a: 'tl', m: 1, n: 2 }), 'Tiri liberi 1 su 2');
console.log('ok tiri liberi');

// tabella per Excel
const csv = L.toCSV([{ date: '2026-12-13', opp: 'Rieti; "B"', events: [{ p: 'a', a: 'pt2' }, { p: 'a', a: 'tl', m: 1, n: 2 }, { a: 'avv', n: 3 }] }],
  [{ id: 'a', num: '7', name: '=HYPERLINK("x")' }, { id: 'b', num: '8', name: 'Non ha giocato' }]).split('\r\n');
assert.ok(csv[0].startsWith('﻿Data;Avversario;'));
assert.strictEqual(csv.length, 2);
assert.strictEqual(csv[1], '2026-12-13;"Rieti; ""B""";3;3;7;"\'=HYPERLINK(""x"")";3;1;1;0;0;1;2;0;0;0;0;0;0;0;0;0');
console.log('ok tabella');

// quarto per quarto
const qg = { events: [{ p: 'a', a: 'pt2', q: 1 }, { p: 'b', a: 'pt3', q: 1 }, { a: 'avv', n: 2, q: 1 }, { p: 'a', a: 'tl', m: 1, n: 2, q: 2 },
  { p: 'a', a: 'pp', q: 2 }, { a: 'avv', n: 3, q: 3 }] };
const qs = L.quarterStats(qg);
assert.deepStrictEqual(qs.map(r => [r.q, r.noi, r.avv, r.line.pp, r.line.tla]), [[1, 5, 2, 0, 0], [2, 1, 0, 1, 2], [3, 0, 3, 0, 0]]);
assert.deepStrictEqual(L.seasonQuarters([qg, qg]).map(r => [r.q, r.n, r.noi, r.avv]), [[1, 2, 10, 4], [2, 2, 2, 0], [3, 2, 0, 6]]);
console.log('ok quarti');

// tiri da 2 e da 3: segnati su tentati, sbagliati senza punti, i vecchi senza ok contano fatti
const sh = { events: [{ p: 'a', a: 'pt2', ok: true }, { p: 'a', a: 'pt2', ok: false }, { p: 'a', a: 'pt2' }, { p: 'a', a: 'pt3', ok: false, q: 2 }] };
const sa = L.gameStats(sh).a;
assert.deepStrictEqual([sa.pt2, sa.pt2a, sa.pt3, sa.pt3a, sa.pts], [2, 3, 0, 1, 4]);
assert.strictEqual(L.pct(sa, 'pt2'), '67%');
assert.strictEqual(L.pct(sa, 'pt3'), '0%');
assert.strictEqual(L.pct(L.emptyLine(), 'pt3'), '–');
assert.strictEqual(L.score(sh).noi, 4);
assert.deepStrictEqual(L.quarterStats(sh).map(r => [r.q, r.noi, r.line.pt3a]), [[1, 4, 0], [2, 0, 1]]);
assert.strictEqual(L.evLabel({ a: 'pt3', ok: false }), 'Sbagliato da 3');
assert.strictEqual(L.evLabel({ a: 'pt2' }), 'Canestro da 2');
console.log('ok percentuali');

// correzione dal tabellino
const fg = { events: [{ p: 'a', a: 'pp', t: 1, id: 1 }, { p: 'a', a: 'pp', t: 5, id: 5 }, { p: 'a', a: 'pp', t: 3, id: 3 }, { p: 'b', a: 'pp', t: 2 },
  { p: 'a', a: 'pt2', t: 1, id: 'm1' }, { p: 'a', a: 'pt2', ok: false, t: 2, id: 'x1' }, { p: 'a', a: 'tl', m: 1, n: 2, q: 3, id: 't' }] };
let fx = L.fixEvents(fg, 'a', 'pp', 1);
assert.deepStrictEqual([fx.del.map(e => e.id), fx.add.length], [[3, 5], 0]); // tolte le due più recenti
fx = L.fixEvents(fg, 'a', 'pp', 4);
assert.deepStrictEqual([fx.del.length, fx.add], [0, [{ p: 'a', a: 'pp' }]]);
fx = L.fixEvents(fg, 'a', 'pt2', 2, 5); // da 1/2 a 2/5
assert.deepStrictEqual([fx.del.length, fx.add.filter(e => e.ok).length, fx.add.filter(e => !e.ok).length], [0, 1, 2]);
fx = L.fixEvents(fg, 'a', 'pt2', 0, 0);
assert.deepStrictEqual(fx.del.map(e => e.id).sort(), ['m1', 'x1']);
assert.deepStrictEqual(L.fixEvents(fg, 'a', 'tl', 1, 2), { del: [], add: [] });
fx = L.fixEvents(fg, 'a', 'tl', 2, 3);
assert.deepStrictEqual([fx.del.length, fx.add.map(e => e.m).join(''), fx.add[0].q], [1, '110', 3]);
const after = { events: [...fg.events.filter(e => !fx.del.includes(e)), ...fx.add] };
assert.deepStrictEqual([L.gameStats(after).a.tl, L.gameStats(after).a.tla], [2, 3]);
console.log('ok correzioni');

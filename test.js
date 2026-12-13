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
assert.strictEqual(csv[1], '2026-12-13;"Rieti; ""B""";3;3;7;"\'=HYPERLINK(""x"")";3;1;0;1;2;0;0;0;0;0;0;0;0;0');
console.log('ok tabella');

// quarto per quarto
const qg = { events: [{ p: 'a', a: 'pt2', q: 1 }, { p: 'b', a: 'pt3', q: 1 }, { a: 'avv', n: 2, q: 1 }, { p: 'a', a: 'tl', m: 1, n: 2, q: 2 },
  { p: 'a', a: 'pp', q: 2 }, { a: 'avv', n: 3, q: 3 }] };
const qs = L.quarterStats(qg);
assert.deepStrictEqual(qs.map(r => [r.q, r.noi, r.avv, r.line.pp, r.line.tla]), [[1, 5, 2, 0, 0], [2, 1, 0, 1, 2], [3, 0, 3, 0, 0]]);
assert.deepStrictEqual(L.seasonQuarters([qg, qg]).map(r => [r.q, r.n, r.noi, r.avv]), [[1, 2, 10, 4], [2, 2, 2, 0], [3, 2, 0, 6]]);
console.log('ok quarti');

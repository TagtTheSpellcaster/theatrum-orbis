import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adatta, limita, ingrandisci, sposta, ZOOM_MASSIMO} from '../src/vista.js';

const M = {l: 600, a: 600, L: 1200, A: 840};
const vicino = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);

test('mappa intera e centrata', () => assert.deepEqual(adatta(M), {k: .5, x: 0, y: 90}));

test('lo zoom tiene fermo il punto scelto', () => {
  const v = ingrandisci(adatta(M), 3, 300, 300, M), w = ingrandisci(v, 1.2, 200, 250, M);
  vicino((200 - v.x) / v.k, (200 - w.x) / w.k);
  vicino((250 - v.y) / v.k, (250 - w.y) / w.k);
});

test('limiti di zoom e di spostamento', () => {
  assert.deepEqual(ingrandisci(adatta(M), .1, 10, 10, M), adatta(M));
  const v = ingrandisci(adatta(M), 1000, 300, 300, M);
  vicino(v.k, .5 * ZOOM_MASSIMO);
  const s = sposta(v, 1e6, -1e6, M);
  vicino(s.x, 0); vicino(s.y, M.a - M.A * v.k);
  assert.deepEqual(limita({k: .5, x: 40, y: -3}, M), adatta(M));
});

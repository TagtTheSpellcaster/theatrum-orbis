import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Calcolo} from '../src/calcolo.js';

const vicini = (f, g, valori, tolleranza) => { for (const x of valori) { const a = f(x), b = g(x); assert.ok(Math.abs(a - b) <= tolleranza * Math.max(1e-300, Math.abs(b), f === Calcolo.exp ? 0 : 1), `${x}: ${a} invece di ${b}`); } };
const fra = (a, b, n = 4001) => Array.from({length: n}, (_, i) => a + (b - a) * i / (n - 1));

test('le funzioni del motore valgono quanto quelle del browser', () => {
  for (const k of ['sin', 'cos']) vicini(Calcolo[k], Math[k], [...fra(-10, 10), ...fra(-3000, 3000), 0, Math.PI, Math.PI / 2, Math.PI / 4], 4e-16);
  vicini(Calcolo.exp, Math.exp, [...fra(-699, 700), ...fra(-2, 2), 0], 1e-15);
  vicini(Calcolo.log, Math.log, [...fra(1e-6, 3), ...fra(1, 1e6), 1e-300, 1e300], 1e-13);
  for (const k of ['asin', 'acos']) vicini(Calcolo[k], Math[k], fra(-1, 1), 1e-15);
  vicini(x => Calcolo.pow(x, .6), x => Math.pow(x, .6), fra(0, 1), 1e-15);
  assert.equal(Calcolo.hypot(3, -4), 5);
});

test('il motore usa solo calcoli uguali in ogni browser', () => {
  for (const f of ['calcolo', 'terreno', 'futuro', 'disegno']) {
    const codice = readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    assert.doesNotMatch(codice, /\*\*|Math\.(?!PI\b|abs\b|ceil\b|floor\b|round\b|trunc\b|sign\b|min\b|max\b|sqrt\b|imul\b)\w+|toLocale|Intl|\bDate\b/, f);
  }
});

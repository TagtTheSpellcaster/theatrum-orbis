import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync, readdirSync} from 'node:fs';

const radice = new URL('..', import.meta.url);
const leggi = p => readFileSync(new URL(p, radice), 'utf8');

test('docs/ corrisponde ai sorgenti', () => {
  const r = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['build.py', '--controlla'], {cwd: radice, encoding: 'utf8'});
  assert.equal(r.status, 0, r.stderr || String(r.error));
});

test('la pagina non contiene indirizzi da caricare', () => {
  const p = leggi('docs/index.html');
  assert.doesNotMatch(p, /<(script|img|iframe)[^>]+src=|<link[^>]+href="(?!data:)|@import|url\((?!#)/);
  assert.match(p, /Content-Security-Policy" content="default-src 'none'; script-src 'sha256-/);
});

test('nessun testo diventa HTML', () => {
  for (const f of readdirSync(new URL('src', radice)).filter(f => f.endsWith('.js'))) {
    const codice = leggi(`src/${f}`).replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(codice, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/, f);
  }
});

test('il service worker tocca solo le proprie cache', async () => {
  const eliminate = [], ascolta = {};
  const cache = {open: async () => ({add: async () => {}}), keys: async () => ['arcana-1', 'theatrum-orbis-vecchia', 'altro-theatrum-orbis-1'], delete: async n => eliminate.push(n)};
  const self = {registration: {scope: 'https://x.github.io/theatrum-orbis/'}, addEventListener: (n, f) => { ascolta[n] = f; }, skipWaiting: async () => {}};
  new Function('self', 'caches', leggi('docs/sw.js'))(self, cache);
  await new Promise(ok => ascolta.activate({waitUntil: p => p.then(ok)}));
  assert.deepEqual(eliminate, ['theatrum-orbis-vecchia']);
});

test('contrasto WCAG AA nei due temi', () => {
  const luce = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)
    .reduce((s, x, i) => s + x * [.2126, .7152, .0722][i], 0);
  const contrasto = (a, b) => { const [x, y] = [luce(a), luce(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  const temi = [...leggi('src/stile.css').matchAll(/^:root.*$/gm)].map(([r]) => Object.fromEntries([...r.matchAll(/--(\w+):(#\w{6})/g)].map(m => [m[1], m[2]])));
  assert.equal(temi.length, 2);
  for (const t of temi) {
    for (const [x, y] of [['ink', 'pan'], ['ink', 'bg'], ['mut', 'pan'], ['mut', 'bg'], ['warn', 'pan'], ['acc', 'pan'], ['on', 'acc']]) {
      assert.ok(contrasto(t[x], t[y]) >= 4.5, `${x} su ${y}: ${contrasto(t[x], t[y]).toFixed(2)}`);
    }
    for (const y of ['pan', 'bg']) assert.ok(contrasto(t.bordo, t[y]) >= 3, `bordo su ${y}: ${contrasto(t.bordo, t[y]).toFixed(2)}`);
  }
});

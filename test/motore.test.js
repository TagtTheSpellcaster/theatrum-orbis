import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {Terreno, MOTORE} from '../src/terreno.js';
import {Disegno} from '../src/disegno.js';

const FORME = Object.keys(Terreno.FORME);
// Geografia di riferimento. Se cambia, lo stesso seme non dà più la stessa mappa: aumentare MOTORE e poi aggiornare.
const IMPRONTE = {motore: 1, valori: {
  costa: '8faa705f7c20', orientale: '1d56724d0636', continente: '25b59dacfee2', interno: 'fb528d160751', arcipelago: '2d9b9d58a350', planisfero: '68faf1a45c05',
}};
// Tutte le cifre dei calcoli: devono coincidere in ogni browser. Possono cambiare senza toccare MOTORE solo se le altre impronte restano uguali.
const ESATTE = {costa: '9cb8c6781ce6', orientale: '125650b776b5', continente: '4ed4e4257097', interno: '117ccf7da7a5', arcipelago: '51f4eb5cb6b0', planisfero: '38a2a34dd03d'};
// Le stesse cifre con monti, boschi e acqua diversi da 5: [montagne, foreste, acqua].
const SCELTE = [[2, 8, 0], [9, 1, 3], [7, 3, 10]];
const ESATTE_SCELTE = {
  costa: '9e97a2a42c9d fbc2b3332064 b877fd4c2f22',
  orientale: '71eeab4c6bc0 9d611b00c124 1ed3fbe36d29',
  continente: '67701a765d56 73bd491ec60d 63596ffd5bdb',
  interno: '1acebe84612e e7933c748a2d 4ab3d9066b79',
  arcipelago: 'd0ebcfa6f8e7 c42e80148633 6e1c80f48d6d',
  planisfero: '71d81f79be73 ff35146689db 36c64e43dbf4',
};
const esatta = t => createHash('sha1').update(JSON.stringify([t.citta.map(c => [c.nome, c.x, c.y]), [...t.campo], [...t.stato], [...t.portata], t.strade, t.fiumi.map(f => f.punti)])).digest('hex').slice(0, 12);
const impronta = t => createHash('sha1').update(JSON.stringify([t.titolo, t.citta.map(c => [c.nome, Math.round(c.x), Math.round(c.y), c.rango]),
  t.catene.map(c => c.linea.length), t.fiumi.map(f => f.celle.length), t.stati.map(s => s.nome)])).digest('hex').slice(0, 12);

test('la geografia di un seme non cambia senza cambiare MOTORE', () => {
  assert.equal(MOTORE, IMPRONTE.motore);
  const mappe = FORME.map(f => [f, Terreno.crea({seme: 'orbis', forma: f})]);
  assert.deepEqual(Object.fromEntries(mappe.map(([f, t]) => [f, impronta(t)])), IMPRONTE.valori);
  assert.deepEqual(Object.fromEntries(mappe.map(([f, t]) => [f, esatta(t)])), ESATTE);
});

test('la geografia non cambia neppure con altri monti, boschi e acqua', () => {
  const trovate = Object.fromEntries(FORME.map(forma => [forma, SCELTE.map(([montagne, foreste, acqua]) => esatta(Terreno.crea({seme: 'q3', forma, montagne, foreste, acqua}))).join(' ')]));
  assert.deepEqual(trovate, ESATTE_SCELTE);
});

test('senza nomi restano solo titolo e gradi', () => {
  const t = Terreno.crea({seme: 'orbis'}), d = Disegno.disegna(t, 'tolkien', {nomi: false});
  assert.equal(d.scritte, 0);
  assert.ok(!d.svg.includes(`>${t.citta[0].nome}<`));
});

test('ovale di Ortelio: proiezione e inversa coincidono', () => {
  for (let a = -1.5; a < 1.55; a += .25) for (let b = -3.1; b < 3.15; b += .31) {
    const g = Terreno.Ovale.geo(...Terreno.Ovale.punto(a, b));
    assert.ok(Math.abs(g[0] - a) < 1e-9 && Math.abs(g[1] - b) < 1e-9);
  }
});

test('le due coste hanno il mare dal lato giusto', () => {
  for (const seme of ['a', 'b', 'c']) for (const [forma, mare, terra] of [['costa', 30, 1170], ['orientale', 1170, 30]]) {
    const t = Terreno.crea({seme, forma}), conta = x => Array.from({length: 80}, (_, k) => t.terra(t.cella(x, 20 + k * 10))).filter(Boolean).length;
    assert.ok(conta(terra) > conta(mare) + 20, `${forma} ${seme}`);
  }
});

test('più acqua, meno terra: ogni forma resta abitabile', () => {
  for (const forma of ['continente', 'planisfero']) {
    const mappe = [0, 3, 5, 7, 10].map(acqua => Terreno.crea({seme: 'acqua', forma, acqua})), terre = mappe.map(t => Array.from({length: t.N}, (_, i) => t.terra(i) && t.dentro(t.px(i), t.py(i))).filter(Boolean).length);
    for (let k = 1; k < terre.length; k++) assert.ok(terre[k] < terre[k - 1], `${forma} ${terre}`);
    for (const t of mappe) assert.ok(t.citta.length > 10 && t.stati.length > 2);
  }
});

test('cambiare stile non sposta le città, e i dati sullo schermo sono quelli della mappa', () => {
  for (const forma of ['costa', 'planisfero']) {
    const t = Terreno.crea({seme: 'orbis', forma}), [a, b] = ['tolkien', 'futura'].map(s => Disegno.disegna(t, s));
    assert.deepEqual(a.elementi.map(e => [e.chiave, e.punto]), b.elementi.map(e => [e.chiave, e.punto]));
    let tutto = 0, acqua = 0;
    for (let i = 0; i < t.N; i++) if (t.dentro(t.px(i), t.py(i))) { tutto++; acqua += !(t.ghiacci[i] > 0) && (!t.terra(i) || t.lago[i] > 0); }
    assert.ok(b.svg.includes(`${Math.round(acqua / tutto * 100)}%`));
  }
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nuovaMappa, conScelte, leggiMappa, scriviMappa, nomeFile, semeACaso, Storia} from '../src/dati.js';
import {T} from '../src/testi.js';

test('scrivere e rileggere dà la stessa mappa', () => {
  const m = nuovaMappa({seme: 'è "strano" <b>', forma: 'planisfero', montagne: 0, nomi: false, stile: 'antica'});
  assert.deepEqual(leggiMappa(scriviMappa(m)), {mappa: m, corretti: [], altroMotore: false});
  assert.deepEqual(leggiMappa('\uFEFF' + scriviMappa(m)).mappa, m);
});

test('i campi sconosciuti si conservano', () => {
  const m = {...nuovaMappa(), futuro: {a: [1]}};
  assert.deepEqual(leggiMappa(scriviMappa(m)).mappa, m);
});

test('valori mancanti o sbagliati: predefiniti e segnalati', () => {
  const {mappa, corretti} = leggiMappa(JSON.stringify({formato: 'theatrum-orbis', versioneFormato: 1, seme: 3, forma: 'constructor', montagne: 11, foreste: 2.5, stile: '__proto__'}));
  assert.deepEqual(mappa, nuovaMappa());
  assert.deepEqual(corretti, ['motore', 'seme', 'forma', 'montagne', 'foreste', 'stile', 'nomi']);
  for (const c of corretti) assert.ok(T.file.campi[c], c);
});

test('file non validi: un errore con la sua spiegazione', () => {
  const prova = (testo, codice) => { assert.throws(() => leggiMappa(testo), {codice}); assert.ok(T.file.errori[codice]); };
  prova('', 'json'); prova('{', 'json');
  for (const t of ['null', '3', '[]', '{}', '{"formato":"orbis-fictus"}', '{"formato":"theatrum-orbis"}']) prova(t, 'formato');
  prova('{"formato":"theatrum-orbis","versioneFormato":2}', 'futuro');
});

test('motore diverso: il file si apre e l’app avvisa', () => {
  const {mappa, altroMotore} = leggiMappa(scriviMappa(nuovaMappa({motore: 99})));
  assert.equal(mappa.motore, 99);
  assert.ok(altroMotore);
  assert.equal(conScelte(mappa, {stile: 'antica', seme: mappa.seme}).motore, 99);
  assert.equal(conScelte(mappa, {seme: 'x'}).motore, nuovaMappa().motore);
});

test('annulla e ripeti', () => {
  const a = nuovaMappa(), b = nuovaMappa({seme: 'b'}), c = nuovaMappa({seme: 'c'}), s = new Storia(a);
  assert.equal(s.cambia(nuovaMappa()), false);
  assert.ok(!s.annullabile && !s.ripetibile);
  s.cambia(b); s.cambia(c); s.annulla();
  assert.equal(s.attuale, b);
  s.ripeti(); assert.equal(s.attuale, c);
  s.annulla(); s.annulla(); s.annulla(); assert.equal(s.attuale, a);
  s.cambia(c); assert.ok(!s.ripetibile);
});

test('nomi dei file e semi casuali', () => {
  assert.equal(nomeFile('Città / d’Oro', 'svg'), 'città-d-oro.svg');
  assert.equal(nomeFile('..', 'png'), 'mappa.png');
  for (let k = 0; k < 50; k++) assert.match(semeACaso(), /^[a-z0-9]{6}$/);
});

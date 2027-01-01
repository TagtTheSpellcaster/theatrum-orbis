import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nuovaMappa, conScelte, conModifica, conCitta, senzaCitta, senzaNomi, leggiMappa, scriviMappa, nomeFile, semeACaso, Storia} from '../src/dati.js';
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
  const {mappa, corretti} = leggiMappa(JSON.stringify({formato: 'theatrum-orbis', versioneFormato: 1, seme: 3, forma: 'constructor', montagne: 11, foreste: 2.5, acqua: -1, stile: '__proto__'}));
  assert.deepEqual(mappa, nuovaMappa());
  assert.deepEqual(corretti, ['motore', 'seme', 'forma', 'montagne', 'foreste', 'acqua', 'stile', 'nomi']);
  for (const c of corretti) assert.ok(T.file.campi[c], c);
});

test('file non validi: un errore con la sua spiegazione', () => {
  const prova = (testo, codice) => { assert.throws(() => leggiMappa(testo), {codice}); assert.ok(T.file.errori[codice]); };
  prova('', 'json'); prova('{', 'json');
  for (const t of ['null', '3', '[]', '{}', '{"formato":"orbis-fictus"}', '{"formato":"theatrum-orbis"}']) prova(t, 'formato');
  prova('{"formato":"theatrum-orbis","versioneFormato":3}', 'futuro');
});

test('motore diverso: il file si apre e l’app avvisa', () => {
  const {mappa, altroMotore} = leggiMappa(scriviMappa(nuovaMappa({motore: 99})));
  assert.equal(mappa.motore, 99);
  assert.ok(altroMotore);
  assert.equal(conScelte(mappa, {stile: 'antica', seme: mappa.seme}).motore, 99);
  assert.equal(conScelte(mappa, {seme: 'x'}).motore, nuovaMappa().motore);
});

test('modifiche a mano: si aggiungono, si tolgono e si rileggono', () => {
  const a = conModifica(nuovaMappa(), 'citta/Tarovan', {nome: 'Minas', punto: [10, 20]}), b = conModifica(a, 'citta/Tarovan', {nome: null});
  assert.deepEqual(a.modifiche, {'citta/Tarovan': {nome: 'Minas', punto: [10, 20]}});
  assert.deepEqual(b.modifiche, {'citta/Tarovan': {punto: [10, 20]}});
  assert.deepEqual(conModifica(b, 'citta/Tarovan', {punto: null}), nuovaMappa());
  assert.deepEqual(leggiMappa(scriviMappa(a)), {mappa: a, corretti: [], altroMotore: false});
  assert.deepEqual(conScelte(a, {stile: 'antica', seme: a.seme}).modifiche, a.modifiche);
  assert.deepEqual(conScelte(a, {seme: 'x'}).modifiche, {});
});

test('un file della 0.1 si apre senza segnalazioni', () => {
  const {modifiche, acqua, ...vecchia} = nuovaMappa({versioneFormato: 1});
  assert.deepEqual(leggiMappa(scriviMappa(vecchia)), {mappa: nuovaMappa(), corretti: [], altroMotore: false});
  assert.deepEqual(leggiMappa(scriviMappa({...vecchia, versioneFormato: 2})).corretti, ['acqua']);
  assert.deepEqual(conScelte(conModifica(nuovaMappa(), 'citta/A', {nome: 'B'}), {acqua: 6}).modifiche, {});
});

test('modifiche rovinate: si tiene il resto e si segnala', () => {
  const leggi = modifiche => leggiMappa(JSON.stringify({...nuovaMappa(), modifiche}));
  const {mappa, corretti} = leggi({a: 3, b: {nome: 4, punto: [1, 2]}, c: {punto: [1, 'x'], scritta: [1]}, d: {nome: 'x'.repeat(61)}, e: {nome: '', futuro: 1}});
  assert.deepEqual(mappa.modifiche, {b: {punto: [1, 2]}, e: {nome: '', futuro: 1}});
  assert.deepEqual(corretti, ['modifiche']);
  assert.ok(T.file.campi.modifiche);
  assert.deepEqual(leggi([]).corretti, ['modifiche']);
});

test('città aggiunte e tolte: si scrivono, si rileggono, si eliminano', () => {
  const {mappa: a, chiave} = conCitta(nuovaMappa(), [10, 20], 'Porto');
  assert.match(chiave, /^citta\/#[a-z0-9]{6}$/);
  const b = senzaCitta(conModifica(a, chiave, {rango: 0}), 'citta/Tarovan');
  assert.deepEqual(b.modifiche, {[chiave]: {nome: 'Porto', punto: [10, 20], rango: 0}, 'citta/Tarovan': {tolta: true}});
  assert.deepEqual(leggiMappa(scriviMappa(b)), {mappa: b, corretti: [], altroMotore: false});
  assert.deepEqual(conModifica(senzaCitta(b, chiave), 'citta/Tarovan', {tolta: null}), nuovaMappa());
  const rotta = leggiMappa(JSON.stringify({...nuovaMappa(), modifiche: {a: {rango: 3, tolta: false}, b: {rango: 2}}}));
  assert.deepEqual([rotta.mappa.modifiche, rotta.corretti], [{b: {rango: 2}}, ['modifiche']]);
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

test('nomi eliminati: resta il posto, e si rimettono', () => {
  const a = conModifica(nuovaMappa(), 'citta/A', {punto: [1, 2], nome: 'B'}), b = senzaNomi(a, ['citta/A', 'mari/C']);
  assert.deepEqual(b.modifiche, {'citta/A': {punto: [1, 2], nome: ''}, 'mari/C': {nome: ''}});
  assert.deepEqual(leggiMappa(scriviMappa(b)).mappa, b);
  assert.deepEqual(conModifica(b, 'mari/C', {nome: null}).modifiche, {'citta/A': {punto: [1, 2], nome: ''}});
});

test('forma dei nomi: fuori dai limiti si scarta', () => {
  const {mappa, corretti} = leggiMappa(JSON.stringify(nuovaMappa({modifiche: {'mari/A': {angolo: 90, curva: -50}, 'mari/B': {angolo: 91, curva: 12.5}, 'mari/C': {curva: '3'}}})));
  assert.deepEqual([mappa.modifiche, corretti], [{'mari/A': {angolo: 90, curva: -50}, 'mari/B': {curva: 12.5}}, ['modifiche']]);
});

test('dimensione dei nomi: fuori dai limiti si scarta', () => {
  const {mappa} = leggiMappa(JSON.stringify(nuovaMappa({modifiche: {'mari/A': {dimensione: 50}, 'mari/B': {dimensione: 49, angolo: 1}, 'mari/C': {dimensione: 201, angolo: 1}, 'mari/D': {dimensione: '100', angolo: 1}}})));
  assert.deepEqual(mappa.modifiche, {'mari/A': {dimensione: 50}, 'mari/B': {angolo: 1}, 'mari/C': {angolo: 1}, 'mari/D': {angolo: 1}});
});

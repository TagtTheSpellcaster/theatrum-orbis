import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Terreno, MOTORE} from '../src/terreno.js';
import {Disegno} from '../src/disegno.js';
import {leggiMappa, scriviMappa, nuovaMappa, VERSIONE_FORMATO, SEME_MASSIMO, NOME_MASSIMO} from '../src/dati.js';

// Il contratto con le altre app: se una di queste prove fallisce è il codice a essere sbagliato, non FORMATO.md.
const contratto = readFileSync(new URL('../FORMATO.md', import.meta.url), 'utf8').replace(/\r/g, '');
const esempio = contratto.match(/```json\n([\s\S]*?)```/)[1];
const riga = campo => contratto.split('\n').find(r => r.startsWith('| ') && r.split('|')[1].includes(`\`${campo}\``));
const valori = testo => [...testo.matchAll(/`"?([^`"]+)"?`/g)].map(v => v[1]);

test('contratto: l’esempio si legge, si riscrive uguale e trova i suoi elementi', () => {
  const {mappa, corretti, altroMotore} = leggiMappa(esempio);
  assert.deepEqual([corretti, altroMotore], [[], false]);
  assert.deepEqual(JSON.parse(scriviMappa(mappa)), JSON.parse(esempio));
  assert.deepEqual({...mappa, modifiche: {}}, nuovaMappa());
  const t = Terreno.crea(mappa), chiavi = new Set([...t.citta, ...t.catene].map(e => e.chiave));
  for (const k of Object.keys(mappa.modifiche)) assert.ok(k.startsWith(Terreno.AGGIUNTA) || chiavi.has(k), k);
  const u = Terreno.applica(t, mappa.modifiche);
  assert.ok(u.citta.some(c => c.nome === 'Porto Lungo' && c.rango === 2) && !u.citta.some(c => c.nome === 'Korolne'));
});

test('contratto: campi, valori e limiti sono quelli del codice', () => {
  for (const campo of Object.keys(nuovaMappa())) assert.ok(riga(campo), campo);
  assert.deepEqual(valori(riga('forma').split('|')[2]), Object.keys(Terreno.FORME));
  assert.deepEqual(valori(riga('stile').split('|')[2]), Object.keys(Disegno.STILI));
  assert.deepEqual(valori(contratto.match(/I tipi sono (.*?)\. Il valore/)[1]).sort(), ['titolo', ...Terreno.TIPI].sort());
  assert.ok(riga('motore').includes(`ora \`${MOTORE}\``) && riga('versioneFormato').includes(`ora \`${VERSIONE_FORMATO}\``));
  assert.ok(riga('seme').includes(`massimo ${SEME_MASSIMO} `) && riga('nome').includes(`massimo ${NOME_MASSIMO} `));
});

test('contratto: i campi facoltativi futuri restano anche dopo una modifica', () => {
  const dati = {...JSON.parse(esempio), luoghi: {'citta/Toredria': 'x'}};
  dati.modifiche['citta/Toredria'].futuro = [1];
  const {mappa, corretti} = leggiMappa(JSON.stringify(dati));
  assert.deepEqual([JSON.parse(scriviMappa(mappa)), corretti], [dati, []]);
});

test('contratto: le chiavi sono uniche e non dipendono dalle modifiche', () => {
  const chiavi = t => Terreno.TIPI.flatMap(k => t[k].map(e => e.chiave).filter(Boolean));
  for (const forma of ['costa', 'planisfero']) {
    const t = Terreno.crea({seme: 'chiavi', forma}), prima = chiavi(t), c = t.citta[0].chiave;
    assert.equal(new Set(prima).size, prima.length);
    assert.deepEqual(chiavi(Terreno.applica(t, {[c]: {nome: 'Altro', punto: [600, 400]}})), prima);
  }
});

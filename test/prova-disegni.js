// Prove dei disegni, divise in due file perché Node le esegua insieme.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Terreno} from '../src/terreno.js';
import {Disegno} from '../src/disegno.js';

const STILI = Object.keys(Disegno.STILI);

export function provaDisegni(forme) {
  for (const forma of forme) test(`disegni validi e ripetibili: ${forma}`, () => {
    for (const [seme, montagne, foreste, acqua] of [['orbis', 5, 5, 5], ['', 0, 0, 0], ['<b>&"\u0000', 10, 10, 10], ['s7', 5, 5, 7]]) {
      const fai = () => Terreno.crea({seme, forma, montagne, foreste, acqua}), t = fai(), copia = seme === 's7' && fai();
      for (const stile of STILI) {
        const d = Disegno.disegna(t, stile);
        assert.doesNotMatch(d.svg, /NaN|undefined|Infinity|<b>| style=/);
        if (copia) assert.equal(Disegno.disegna(copia, stile).svg, d.svg);
      }
    }
  });
}

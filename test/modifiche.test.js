import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Terreno} from '../src/terreno.js';
import {Disegno} from '../src/disegno.js';
import {T} from '../src/testi.js';

const posti = d => new Map(d.elementi.map(e => [e.chiave, JSON.stringify([e.nome, e.centro, e.punto])]));
const figure = d => d.svg.match(/<path class="[a-z ]+"[^>]*>/g) ?? [];

for (const [forma, stile] of [['costa', 'tolkien'], ['planisfero', 'antica'], ['interno', 'futura']]) {
  const t = Terreno.crea({seme: 'orbis', forma}), d = Disegno.disegna(t, stile), c = t.citta[5];
  const con = m => Disegno.disegna(Terreno.applica(t, m), stile);

  test(`${forma}: un cambiamento non muove il resto`, () => {
    const altro = forma !== 'planisfero' ? t.catene[0] : t.mari[0];
    const u = con({[c.chiave]: {nome: 'Gondolin', punto: [c.x + 12, c.y + 8]}, [altro.chiave]: {nome: 'Oltre il Mondo Conosciuto', scritta: [600, 400]}});
    const a = posti(d), b = posti(u), diversi = [...a].filter(([k, v]) => b.get(k) !== v).map(([k]) => k);
    assert.deepEqual(diversi.sort(), [c.chiave, altro.chiave].sort());
    assert.deepEqual(u.elementi.find(e => e.chiave === altro.chiave).centro.map(Math.round), [600, 400]);
    const note = new Set(figure(d)), nuove = figure(u);
    if (nuove.length) assert.ok(nuove.filter(f => note.has(f)).length > nuove.length * .97, 'i tratti delle altre figure restano uguali');
    assert.doesNotMatch(u.svg, /NaN|undefined|Infinity/);
  });

  test(`${forma}: ripristinare dà lo stesso disegno`, () => assert.equal(con({}).svg, d.svg));
}

const t = Terreno.crea({seme: 'orbis'}), citta = t.citta[0];
const disegna = m => Disegno.disegna(Terreno.applica(t, m), 'tolkien');

test('la scritta di una città segue la città', () => {
  const e = disegna({[citta.chiave]: {punto: [500, 300], scritta: [0, -20]}}).elementi.find(e => e.chiave === citta.chiave);
  assert.deepEqual(e.punto, [500, 300]);
  assert.deepEqual(e.centro.map(Math.round), [500, 280]);
});

test('città in mare: si disegna, avvisa e resta senza strade', () => {
  let mare = 0;
  while (t.daTerra[mare] < 60 || !t.dentro(t.px(mare), t.py(mare), 80)) mare++;
  const punto = [t.px(mare), t.py(mare)], u = Terreno.applica(t, {[citta.chiave]: {punto}}), e = Disegno.disegna(u, 'tolkien').elementi.find(e => e.chiave === citta.chiave);
  assert.equal(e.avviso, 'mare');
  assert.ok(T.avvisi.mare && e.centro);
  assert.ok(u.strade.flat().every(p => Math.hypot(p[0] - punto[0], p[1] - punto[1]) > 30));
});

test('le strade raggiungono una città spostata', () => {
  const c = t.citta.find(c => c.rango === 1 && t.strade.some(l => [l[0], l.at(-1)].some(p => Math.hypot(p[0] - c.x, p[1] - c.y) < 9))), i = [...Array(t.N).keys()].find(i => {
    const d = Math.hypot(t.px(i) - c.x, t.py(i) - c.y);
    return d > 40 && d < 60 && t.daMare[i] > 20 && t.rilievo[i] < .05 && t.massa(i) === c.massa && !t.fiume[i] && !t.lago[i];
  }), punto = [t.px(i) + 1, t.py(i) + 1], u = Terreno.applica(t, {[c.chiave]: {punto}});
  assert.ok(u.strade.some(l => [l[0], l.at(-1)].some(p => Math.hypot(p[0] - punto[0], p[1] - punto[1]) < 1)));
});

test('nomi strani, vuoti o lunghissimi', () => {
  for (const nome of ['<b>&"\u0001\ud800', '', ' ', 'x'.repeat(60), '東京', 'a b c d']) {
    const m = Object.fromEntries([...Terreno.TIPI.map(k => t[k].find(e => e.chiave)).filter(Boolean).map(e => e.chiave), `titolo/${t.titolo}`].map(k => [k, {nome}])), d = disegna(m);
    assert.doesNotMatch(d.svg, /NaN|undefined|Infinity|<b>|[\u0000-\u0008]|[\ud800-\udbff](?![\udc00-\udfff])/);
  }
  const d = disegna({[citta.chiave]: {nome: ''}});
  assert.equal(d.elementi.find(e => e.chiave === citta.chiave).centro, null);
  assert.ok(!d.senzaPosto.includes(''));
});

test('un nome senza posto si può mettere a mano', () => {
  for (let k = 0; k < 12; k++) {
    const t = Terreno.crea({seme: 's' + k}), e = Disegno.disegna(t, 'antica').elementi.find(e => e.vicino && !e.centro);
    if (!e) continue;
    const scritta = e.punto ? [0, 30] : [600, 400], dopo = Disegno.disegna(Terreno.applica(t, {[e.chiave]: {scritta}}), 'antica').elementi.find(x => x.chiave === e.chiave);
    assert.ok(dopo.centro);
    return;
  }
  assert.fail('nessun caso da provare');
});

test('modifiche senza elemento: ignorate', () => assert.equal(disegna({'citta/Inesistente': {nome: 'x'}, '__proto__x': {punto: [1, 2]}}).svg, disegna({}).svg));
test('ogni tipo ha un nome nell’interfaccia', () => { for (const k of ['titolo', ...Terreno.TIPI]) assert.ok(T.tipi[k], k); });

for (const [forma, stile] of [['costa', 'antica'], ['planisfero', 'tolkien']]) test(`${forma}: aggiungere, togliere o cambiare importanza non muove il resto`, () => {
  const t = Terreno.crea({seme: 'orbis', forma}), a = posti(Disegno.disegna(t, stile)), [via, , cambiata] = t.citta;
  const u = Terreno.applica(t, {'citta/#abc': {nome: 'Porto', punto: [600, 420], rango: 2}, [via.chiave]: {tolta: true}, [cambiata.chiave]: {rango: 1}}), d = Disegno.disegna(u, stile), b = posti(d);
  assert.deepEqual([...a].filter(([k, v]) => b.get(k) !== v).map(([k]) => k).filter(k => k !== cambiata.chiave), [via.chiave]);
  assert.deepEqual([...b.keys()].filter(k => !a.has(k)), ['citta/#abc']);
  const e = d.elementi.find(e => e.aggiunta);
  assert.deepEqual([e.punto, e.nome, e.rango], [[600, 420], 'Porto', forma === 'costa' ? 2 : 1]);
  assert.ok(e.centro && d.elementi.find(e => e.chiave === cambiata.chiave).centro);
  assert.deepEqual(u.tolte.map(c => c.chiave), [via.chiave]);
  assert.doesNotMatch(d.svg, /NaN|undefined|Infinity/);
  assert.equal(t.citta[0], via, 'la geografia del seme non cambia');
});

test('le strade raggiungono una città aggiunta e lasciano una tolta', () => {
  const c = t.citta.find(c => c.rango === 1 && t.strade.some(l => [l[0], l.at(-1)].some(p => Math.hypot(p[0] - c.x, p[1] - c.y) < 9)));
  const tocca = (strade, x, y) => strade.some(l => [l[0], l.at(-1)].some(p => Math.hypot(p[0] - x, p[1] - y) < 9));
  const i = [...Array(t.N).keys()].find(i => { const d = Math.hypot(t.px(i) - c.x, t.py(i) - c.y); return d > 50 && d < 70 && t.daMare[i] > 20 && t.rilievo[i] < .05 && t.massa(i) === c.massa && !t.lago[i] && !tocca(t.strade, t.px(i), t.py(i)); });
  const u = Terreno.applica(t, {'citta/#abc': {nome: 'Porto', punto: [t.px(i), t.py(i)]}});
  assert.ok(tocca(u.strade, t.px(i), t.py(i)));
  assert.ok(!tocca(Terreno.applica(t, {[c.chiave]: {tolta: true}}).strade, c.x, c.y));
});

test('tutte le città tolte, città senza posto o senza nome', () => {
  const nessuna = disegna(Object.fromEntries(t.citta.map(c => [c.chiave, {tolta: true}])));
  assert.ok(!nessuna.elementi.some(e => e.punto));
  assert.doesNotMatch(nessuna.svg, /NaN|undefined/);
  assert.equal(disegna({'citta/#a': {nome: 'x'}}).svg, disegna({}).svg);
  assert.equal(disegna({'citta/#a': {punto: [600, 420]}}).elementi.find(e => e.aggiunta).centro, null);
});

test('il nome proposto è nuovo', () => {
  const noti = t.citta.map(c => c.nome);
  for (let k = 0; k < 50; k++) assert.ok(!noti.includes(Terreno.inventaNome(noti, k)));
});

/* ---------- forma dei nomi ---------- */

test('forma: ogni nome si inclina e si curva attorno al suo centro, senza muovere gli altri', () => {
  for (const [forma, stile] of [['costa', 'tolkien'], ['planisfero', 'antica'], ['interno', 'futura']]) {
    const t = Terreno.crea({seme: 'orbis', forma}), d = Disegno.disegna(t, stile), prima = posti(d);
    for (const tipo of Terreno.TIPI) {
      const e = d.elementi.find(e => e.tipo === tipo && e.centro);
      if (!e) continue;
      const u = Disegno.disegna(Terreno.applica(t, {[e.chiave]: {angolo: -30, curva: 20}}), stile), n = u.elementi.find(x => x.chiave === e.chiave);
      assert.deepEqual([Math.round(n.forma.angolo), Math.round(n.forma.curva), n.forma.dritta], [-30, 20, e.forma.dritta], `${forma} ${tipo}`);
      assert.ok(Math.hypot(n.centro[0] - e.centro[0], n.centro[1] - e.centro[1]) < .01);
      assert.deepEqual([...posti(u)].filter(([k, v]) => k !== e.chiave && prima.get(k) !== v), []);
      assert.ok(u.svg.includes(`d="${Disegno.linea(n.centro, n.forma)}"`));
      assert.doesNotMatch(u.svg, /NaN|undefined|Infinity/);
    }
  }
});

test('forma: una misura mancante resta quella del disegno, e con zero il nome è dritto', () => {
  const mare = disegna({}).elementi.find(e => e.tipo === 'mari' && e.centro), di = m => disegna({[mare.chiave]: m}).elementi.find(e => e.chiave === mare.chiave).forma;
  assert.ok(!mare.forma.dritta && Math.abs(mare.forma.curva - 5) < .5 && Math.abs(mare.forma.angolo) < .01);
  assert.ok(Math.abs(di({angolo: 25}).curva - mare.forma.curva) < .01);
  assert.ok(Math.abs(di({curva: -10}).angolo - mare.forma.angolo) < .01);
  assert.ok(Math.abs(di({angolo: 0, curva: 0}).curva) < .01);
  assert.equal(disegna({[citta.chiave]: {angolo: 0, curva: 0}}).svg, disegna({}).svg);
});

test('forma: si combina con nome e posto, anche per città spostate o aggiunte', () => {
  const e = disegna({[citta.chiave]: {nome: 'Porto Lunghissimo', punto: [500, 300], scritta: [10, -20], angolo: 45}}).elementi.find(e => e.chiave === citta.chiave);
  assert.deepEqual([e.centro.map(Math.round), Math.round(e.forma.angolo)], [[510, 280], 45]);
  const a = disegna({'citta/#x': {nome: 'Nuova', punto: [500, 300], curva: 30}}).elementi.find(e => e.aggiunta);
  assert.equal(Math.round(a.forma.curva), 30);
});

test('forma: un nome su due righe passa su una riga, intero', () => {
  let visto = 0;
  for (const seme of ['orbis', 'a', 'b', 'c']) {
    const t = Terreno.crea({seme}), righe = Disegno.disegna(t, 'tolkien').svg.match(/data-k="(boschi[^"]*)"[^>]*><tspan[^>]*>[^<]*<\/tspan><tspan/);
    if (!righe) continue;
    visto++;
    const s = Disegno.disegna(Terreno.applica(t, {[righe[1]]: {angolo: 20}}), 'tolkien').svg;
    assert.ok(s.includes(`text-anchor="middle">${righe[1].slice(7)}</textPath>`));
  }
  assert.ok(visto);
});

test('dimensione: cambia il nome scelto e nessun altro, attorno al suo centro', () => {
  for (const [forma, stile] of [['costa', 'tolkien'], ['planisfero', 'antica'], ['interno', 'futura']]) {
    const t = Terreno.crea({seme: 'orbis', forma}), d = Disegno.disegna(t, stile), prima = posti(d), corpo = (d, k) => +d.svg.split(`data-k="${k}" font-size="`)[1].split('"')[0];
    for (const tipo of Terreno.TIPI) {
      const e = d.elementi.find(e => e.tipo === tipo && e.centro);
      if (!e) continue;
      assert.equal(e.forma.dimensione, 100);
      for (const dimensione of [50, 200]) {
        const u = Disegno.disegna(Terreno.applica(t, {[e.chiave]: {dimensione}}), stile), n = u.elementi.find(x => x.chiave === e.chiave), f = dimensione / 100;
        assert.ok(Math.abs(corpo(u, e.chiave) - corpo(d, e.chiave) * f) < .01, `${forma} ${tipo}`);
        for (const i of [0, 1]) assert.ok(Math.abs(n.centro[i] - e.centro[i] - e.forma.crescita[i] * (f - 1)) < .01);
        if (tipo !== 'citta') assert.deepEqual(e.forma.crescita, [0, 0]);
        assert.deepEqual([...posti(u)].filter(([k, v]) => k !== e.chiave && prima.get(k) !== v), []);
        assert.doesNotMatch(u.svg, /NaN|undefined|Infinity/);
      }
    }
  }
});

test('dimensione: il nome di una città non finisce sul segno, e si combina con il resto', () => {
  for (const c of disegna({}).elementi.filter(e => e.tipo === 'citta' && e.centro)) {
    const d = disegna({[c.chiave]: {dimensione: 200}}), n = d.elementi.find(e => e.chiave === c.chiave), [x, y] = d.svg.match(new RegExp(`<text x="([\\d.-]+)" y="([\\d.-]+)" data-k="${c.chiave}"`)).slice(1).map(Number);
    const larga = 2 * (n.centro[0] - x), alta = +d.svg.split(`data-k="${c.chiave}" font-size="`)[1].split('"')[0] * .75, [a, b] = c.punto;
    assert.ok(a < x || a > x + larga || b > y || b < y - alta, c.nome);
  }
  const e = disegna({[citta.chiave]: {nome: 'Porto', punto: [500, 300], scritta: [10, -20], angolo: 45, dimensione: 150}}).elementi.find(e => e.chiave === citta.chiave);
  assert.deepEqual([e.centro.map(Math.round), Math.round(e.forma.angolo), e.forma.dimensione, e.forma.crescita], [[510, 280], 45, 150, [0, 0]]);
  assert.equal(disegna({[citta.chiave]: {dimensione: 100}}).svg, disegna({}).svg);
});

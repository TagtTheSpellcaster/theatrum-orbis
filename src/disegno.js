// Motore: disegna in SVG la geografia di terreno.js. Restituisce testo: non usa la pagina.
import {Calcolo} from './calcolo.js';
import {Terreno} from './terreno.js';
import {Futuro} from './futuro.js';

export const Disegno = (() => {
  const T = Terreno, {sin, cos, asin, hypot, quad} = Calcolo;
  const STILI = {
    tolkien: {
      nome: 'Tolkien', carta: '#f3ead2', mare: '#f3ead2', monte: '#f6eed9', inchiostro: '#221d18', rosso: '#a3271b', strada: '#a3271b',
      font: "'Palatino Linotype','Book Antiqua',Palatino,'URW Palladio L',serif", ruvido: 1.5, macchia: .1,
    },
    antica: {
      nome: 'Mappa antica', carta: '#e9d6a6', mare: '#d8cda6', monte: '#dcc08a', inchiostro: '#4a3018', rosso: '#8c2f1c', strada: '#8a5a32',
      font: "'Palatino Linotype','Book Antiqua',Palatino,'URW Palladio L',serif", ruvido: 1.1, macchia: .34,
    },
    futura: Futuro.STILE,
  };
  const RAD = Math.PI / 180;
  const TINTE = ['#c8553d', '#6f8f4e', '#d9a129', '#5b7f93', '#9a5f86'];
  const n1 = x => (Math.round(x * 10) / 10).toString();
  // i caratteri che XML non ammette renderebbero illeggibile tutto il disegno
  const esc = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const linea = l => 'M' + l.map(p => `${n1(p[0])} ${n1(p[1])}`).join('L');
  const chiusa = l => linea(l) + 'Z';
  const ammorbidisci = l => l.map((p, i) => { const a = l[(i || l.length) - 1], b = l[(i + 1) % l.length]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
  const larghezza = (t, corpo, spazio = 0) => [...t].reduce((s, c) => s + (c === ' ' ? .28 : /[MW]/.test(c) ? .95 : /[A-Z]/.test(c) ? .7 : /[iljtfr]/.test(c) ? .36 : .53), 0) * corpo + t.length * spazio;

  /* ---------- simboli ---------- */

  function monteTolkien(x, y, s, r) {
    const h = s * r.tra(1, 1.25), a = s * r.tra(.62, .75), b = s * r.tra(.62, .8), cx = x + s * r.tra(-.08, .08), v = y - h, j = () => s * r.tra(-.045, .045);
    const sinistra = [[x - a, y], [x - a * .62 + j(), y - h * .3 + j()], [x - a * .32 + j(), y - h * .62 + j()], [cx, v]];
    const des = [[cx, v], [x + b * .24 + j(), y - h * .7 + j()], [x + b * .6 + j(), y - h * .34 + j()], [x + b, y]];
    let d = linea([...sinistra, ...des.slice(1)]), ombra = '';
    // il crinale scende dalla cima; i tratti d'ombra partono da lì, paralleli al versante destro
    const piede = [x + s * r.tra(-.08, .1), y - h * .12], n = Math.max(3, Math.round(s / 3.6));
    const crinale = t => [cx + (piede[0] - cx) * t + sin(t * 7) * s * .035, v + (piede[1] - v) * t];
    d += linea([0, .25, .5, .75, 1].map(crinale));
    for (let k = 1; k <= n; k++) {
      const t = k / (n + .6), p = crinale(t), l = Math.min((y - p[1]) / h, .2 + .34 * t + r.tra(-.04, .06));
      ombra += linea([p, [p[0] + (x + b - cx) * l, p[1] + h * l]]);
    }
    if (s > 13) { const t = r.tra(.3, .45); ombra += linea([[cx - a * t, v + h * (t + .12)], [cx - a * (t - .06), v + h * (t + .3)]]); }
    return `<path class="m" d="${linea([...sinistra, ...des.slice(1)])}Z" stroke="none"/><path class="t" d="${d}"/><path class="o" d="${ombra}"/>`;
  }

  function monteAntico(x, y, s, r) {
    const h = s * r.tra(.85, 1.1), a = s * r.tra(.66, .8), b = s * r.tra(.66, .8), cx = x + s * r.tra(-.1, .06), v = y - h;
    const sinistra = `M${n1(x - a)} ${n1(y)}C${n1(x - a * .5)} ${n1(y - h * .25)} ${n1(cx - a * .42)} ${n1(v + h * .04)} ${n1(cx)} ${n1(v)}`;
    const des = `C${n1(cx + b * .3)} ${n1(v + h * .1)} ${n1(x + b * .5)} ${n1(y - h * .3)} ${n1(x + b)} ${n1(y)}`;
    const ombra = `M${n1(cx)} ${n1(v)}${des}Q${n1(x + b * .45)} ${n1(y - h * .02)} ${n1(x + b * .12)} ${n1(y - h * .06)}Q${n1(cx + s * .14)} ${n1(y - h * .5)} ${n1(cx)} ${n1(v)}Z`;
    let tratti = '';
    const n = Math.max(2, Math.round(s / 4));
    for (let k = 1; k <= n; k++) { const t = k / (n + 1), X = cx + (b * .8) * t, Y = v + h * (t * .85 + .05); tratti += `M${n1(X)} ${n1(Y)}q${n1(s * .02)} ${n1(h * .12)} ${n1(-s * .04)} ${n1(Math.min(h * .3, y - Y))}`; }
    return `<path class="m" d="${sinistra}${des}Z" stroke="none"/><path class="w" d="${ombra}"/><path class="t" d="${sinistra}${des}"/><path class="o" d="${tratti}"/>`;
  }

  const colle = (x, y, s, r, antica) => {
    const a = s * r.tra(.8, 1.1), h = s * r.tra(.45, .65);
    const arco = `M${n1(x - a)} ${n1(y)}Q${n1(x - a * .1)} ${n1(y - h * 2)} ${n1(x + a)} ${n1(y)}`;
    return `<path class="m" d="${arco}Z" stroke="none"/>${antica ? `<path class="w" d="M${n1(x)} ${n1(y - h)}Q${n1(x + a * .5)} ${n1(y - h)} ${n1(x + a)} ${n1(y)}L${n1(x + a * .2)} ${n1(y)}Z"/>` : ''}<path class="t" d="${arco}"/><path class="o" d="M${n1(x + a * .3)} ${n1(y - h * .78)}l${n1(a * .2)} ${n1(h * .5)}M${n1(x + a * .55)} ${n1(y - h * .5)}l${n1(a * .14)} ${n1(h * .35)}"/>`;
  };

  function albero(x, y, s, r, antica) {
    const w = s * r.tra(.48, .6), h = s * r.tra(.95, 1.15), v = y - s * .3;
    const chioma = `M${n1(x - w)} ${n1(v)}q${n1(-w * .45)} ${n1(-h * .42)} ${n1(w * .35)} ${n1(-h * .55)}q${n1(w * .6)} ${n1(-h * .5)} ${n1(w * 1.15)} ${n1(-h * .05)}q${n1(w * .75)} ${n1(h * .2)} ${n1(w * .5)} ${n1(h * .6)}q${n1(-w)} ${n1(h * .22)} ${n1(-w * 2)} 0Z`;
    const ombra = antica ? `M${n1(x + w * .2)} ${n1(v)}q${n1(w * .6)} ${n1(-h * .2)} ${n1(w * .45)} ${n1(-h * .7)}` : `M${n1(x + w * .25)} ${n1(v - h * .1)}l${n1(w * .55)} ${n1(-h * .2)}M${n1(x + w * .3)} ${n1(v - h * .32)}l${n1(w * .5)} ${n1(-h * .18)}`;
    return `<path class="t a" d="M${n1(x)} ${n1(y)}V${n1(v)}${chioma}"/><path class="o" d="${ombra}"/>`;
  }

  function centro(c, st, antica) {
    const {x, y, rango} = c, X = n1(x), Y = n1(y);
    if (!antica) return rango === 0 ? `<circle cx="${X}" cy="${Y}" r="4.6" fill="${st.carta}" stroke="${st.rosso}" stroke-width="1.5"/><circle cx="${X}" cy="${Y}" r="1.9" fill="${st.rosso}"/>`
      : rango === 1 ? `<circle cx="${X}" cy="${Y}" r="2.9" fill="${st.rosso}" stroke="${st.carta}" stroke-width=".8"/>`
        : `<circle cx="${X}" cy="${Y}" r="2.3" fill="${st.carta}" stroke="${st.inchiostro}" stroke-width="1.1"/>`;
    const casa = (a, b, l, h, tetto) => `<path d="M${n1(x + a)} ${n1(y + b)}v${-h}h${l}v${h}z" fill="#f2e3bd"/><path d="M${n1(x + a - .7)} ${n1(y + b - h)}l${n1(l / 2 + .7)} ${-tetto}l${n1(l / 2 + .7)} ${tetto}z" fill="${st.rosso}"/>`;
    const punto = `<circle cx="${X}" cy="${Y}" r="1.7" fill="#f2e3bd"/>`;
    return `<g stroke="${st.inchiostro}" stroke-width=".8" stroke-linejoin="round">${rango === 0 ? casa(-9, -1, 5, 7, 4) + casa(4, -1, 5, 7, 4) + casa(-3, -1, 6, 11, 6) + casa(-5, 0, 10, 4, 2) : rango === 1 ? casa(-5, -1, 4, 5, 3) + casa(0, -1, 4, 8, 5) : ''}${punto}</g>`;
  }

  function rosa(x, y, r, st, antica) {
    const petali = (da, lungo, corto) => [0, 1, 2, 3].map(k => {
      const a = da + k * Math.PI / 2, p = (b, l) => `${n1(sin(a + b) * l)} ${n1(-cos(a + b) * l)}`;
      return `<path d="M0 0L${p(-Math.PI / 4, corto)}L${p(0, lungo)}Z" fill="${st.carta}"/><path d="M0 0L${p(Math.PI / 4, corto)}L${p(0, lungo)}Z" fill="${antica && da ? st.rosso : st.inchiostro}"/>`;
    }).join('');
    const g = antica ? `<circle r="${n1(r * .62)}" fill="${st.carta}" fill-opacity=".6"/><circle r="${n1(r * .56)}" fill="none"/>${petali(Math.PI / 4, r * .7, r * .2)}${petali(0, r, r * .22)}<circle r="${n1(r * .1)}" fill="${st.carta}"/>`
      : `<path d="M0 ${n1(r * .8)}V${n1(-r * .8)}M${n1(-r * .5)} 0H${n1(r * .5)}" fill="none"/>${petali(0, r * .55, r * .1)}`;
    return `<g transform="translate(${n1(x)} ${n1(y)})" stroke="${st.inchiostro}" stroke-width=".8" stroke-linejoin="round">${g}<text y="${n1(-r - 4)}" text-anchor="middle" font-size="${n1(r * .34 + 3)}" fill="${st.inchiostro}" stroke="none">N</text></g>`;
  }

  const nave = (x, y, st) => `<g transform="translate(${n1(x)} ${n1(y)})" stroke="${st.inchiostro}" stroke-width=".9" stroke-linejoin="round" stroke-linecap="round" fill="${st.carta}">
<path d="M-18 0Q-16 8 -10 9H10Q16 7 20-4L13-1H-11L-13-6H-19Z"/><path d="M-9-2V-24M2-2V-31M12-2V-22" fill="none"/><path d="M-14-20Q-7-14-13-7H-4Q0-14-5-20ZM-4-27Q4-18-3-7H8Q12-18 7-27ZM8-19Q13-14 9-8H16Q19-14 15-19Z"/>
<path d="M2-31l7-2-7-2M-9-24l6-1.5-6-1.5" fill="${st.rosso}"/><path d="M-14 3H15M-26 12q4-3 8 0t8 0 8 0 8 0 8 0 8 0M-19 16q4-3 8 0t8 0 8 0 8 0" fill="none" stroke-width=".7"/></g>`;

  /* ---------- nomi ---------- */

  function arco(a, b, c, n = 24) {
    const l = [], kx = 2 * b[0] - (a[0] + c[0]) / 2, ky = 2 * b[1] - (a[1] + c[1]) / 2;
    for (let i = 0; i <= n; i++) { const s = i / n, u = (1 - s) * (1 - s), v = 2 * s * (1 - s), w = s * s; l.push([u * a[0] + v * kx + w * c[0], u * a[1] + v * ky + w * c[1]]); }
    return l;
  }
  /* Le aree da occupare o da valutare sono elenchi piatti x, y, x, y…: se ne provano decine di migliaia per ogni mappa. */
  const ALTEZZE = [-.15, .15, .45, .8];
  function fascia(l, corpo) {
    const punti = [];
    for (let i = 0; i < l.length; i++) {
      const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], m = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / m, ny = -(b[0] - a[0]) / m;
      for (let j = 0; j < 4; j++) punti.push(l[i][0] + nx * ALTEZZE[j] * corpo, l[i][1] + ny * ALTEZZE[j] * corpo);
    }
    return punti;
  }

  /** Le celle già occupate e il costo di scrivere su quelle libere. */
  function creaPosti(t, antica) {
    const {N, P, cella} = t, occupato = new Uint8Array(N), peso = new Float32Array(N);
    const segna = (x, y, k) => { const i = cella(x, y); peso[i] = Math.max(peso[i], k); };
    for (let i = 0; i < N; i++) peso[i] = (t.rilievo[i] > .2 ? 3 : t.rilievo[i] > .1 ? .6 : 0) + (t.bosco[i] ? .25 : 0) + (t.terra(i) ? t.daMare[i] < 6 ? 2 : 0 : t.daTerra[i] < 6 ? 1.5 : 0);
    for (const l of t.strade) for (const p of l) segna(...p, .7);
    for (const f of t.fiumi) for (const p of f.punti) segna(p[0], p[1], 1);
    const occupa = punti => { for (let n = 0; n < punti.length; n += 2) occupato[cella(punti[n], punti[n + 1])] = 1; };
    const riquadro = (x, y, w, h) => { const l = []; for (let b = y; b < y + h + P; b += P) for (let a = x; a < x + w + P; a += P) l.push(Math.min(a, x + w), Math.min(b, y + h)); return l; };
    const costo = (punti, extra) => {
      let s = 0;
      for (let n = 0; n < punti.length; n += 2) {
        const x = punti[n], y = punti[n + 1];
        if (!t.dentro(x, y, 22)) return Infinity;
        const i = cella(x, y);
        if (occupato[i]) return Infinity;
        s += peso[i] + (extra ? extra(i) : 0);
      }
      return s / (punti.length / 2);
    };
    occupa(riquadro(t.cartiglio.x, t.cartiglio.y, t.cartiglio.w, t.cartiglio.h));
    occupa(riquadro(t.rosa.x - t.rosa.r, t.rosa.y - t.rosa.r * 1.4, t.rosa.r * 2, t.rosa.r * 2.4));
    for (const c of t.citta) occupa(antica && c.rango < 2 ? riquadro(c.x - 9, c.y - (c.rango ? 14 : 18), 18, c.rango ? 16 : 20) : riquadro(c.x - 4, c.y - 4, 8, 8));
    return {peso, occupa, riquadro, costo, libero: (x, y) => !occupato[cella(x, y)]};
  }

  /* Una scritta è un testo dritto {x, y, w} (y è la linea di base), su più righe {x, y, w, righe} con x al centro,
     oppure curvo {g}, dove g sono i punti della linea di base da sinistra a destra. */
  const testoDi = (e, antica) => e.tipo === 'stati' || e.tipo === 'continenti' || e.tipo === 'mari' && antica ? e.nome.toUpperCase() : e.nome;
  const corpoCitta = (c, mondo) => (mondo ? [12, 10] : [15, 12.5, 11])[c.rango];
  const centroScritta = s => s.g ? s.g[s.g.length >> 1] : s.righe ? [s.x, s.y] : [s.x + s.w / 2, s.y];
  const areaScritta = (s, {riquadro}) => s.g ? fascia(s.g, s.corpo)
    : s.righe ? riquadro(s.x - s.w / 2 - 2, s.y - s.corpo * .8 - 2, s.w + 4, s.corpo * (s.righe.length * 1.05 - .2) + 5)
      : riquadro(s.x - 2, s.y - s.corpo * .8, s.w + 4, s.corpo * .8 + 3);

  /** La stessa scritta con il centro in un altro punto. */
  function porta(s, [X, Y]) {
    const [a, b] = centroScritta(s), dx = X - a, dy = Y - b;
    return s.g ? {...s, g: s.g.map(p => [p[0] + dx, p[1] + dy])} : {...s, x: s.x + dx, y: s.y + dy};
  }

  /** Cambia il testo lasciando la scritta al suo posto: dalla parte della città, oppure centrata. */
  function rinomina(s, testo) {
    const lungo = t => larghezza(t, s.corpo, s.spazio);
    if (s.g) {
      const f = lungo(testo) / (lungo(s.testo) || 1), c = centroScritta(s);
      return {...s, testo, g: s.g.map(p => [c[0] + (p[0] - c[0]) * f, c[1] + (p[1] - c[1]) * f])};
    }
    if (s.righe) {
      const spazi = [...testo.matchAll(/ /g)].map(m => m.index).sort((a, b) => Math.abs(a - testo.length / 2) - Math.abs(b - testo.length / 2));
      const righe = s.righe.length > 1 && spazi.length ? [testo.slice(0, spazi[0]), testo.slice(spazi[0] + 1)] : [testo];
      return {...s, testo, righe, w: Math.max(...righe.map(lungo))};
    }
    const w = lungo(testo);
    return {...s, testo, w, x: s.x + (s.allinea === 'fine' ? s.w - w : s.allinea === 'inizio' ? 0 : (s.w - w) / 2)};
  }

  /* La forma di una scritta: `angolo` in gradi, positivo in senso orario; `curva` è l'altezza dell'arco in centesimi della corda,
     positiva verso l'alto; `corda` è la distanza fra i capi della linea di base. */
  function formaDi(s) {
    if (!s.g) return {angolo: 0, curva: 0, corda: larghezza(s.testo, s.corpo, s.spazio) * 1.12 + s.corpo}; // un po' di agio: un testo più lungo della sua linea si taglia
    const a = s.g[0], b = centroScritta(s), c = s.g.at(-1), corda = hypot(c[0] - a[0], c[1] - a[1]) || 1, dx = (c[0] - a[0]) / corda, dy = Math.max(-1, Math.min(1, (c[1] - a[1]) / corda)), gradi = asin(dy) / RAD;
    return {angolo: dx < 0 ? (dy < 0 ? -180 : 180) - gradi : gradi, curva: ((b[0] - (a[0] + c[0]) / 2) * dy - (b[1] - (a[1] + c[1]) / 2) * dx) / corda * 100, corda};
  }
  /** Inizio, mezzo e fine della linea di base con quel centro e quella forma. */
  function capi([x, y], {angolo, curva, corda}) {
    const dx = cos(angolo * RAD), dy = sin(angolo * RAD), m = corda / 2, h = corda * curva / 100, X = x - dy * h, Y = y + dx * h;
    return [[X - dx * m, Y - dy * m], [x, y], [X + dx * m, Y + dy * m]];
  }
  const tracciato = (a, b, c) => `M${n1(a[0])} ${n1(a[1])}Q${n1(2 * b[0] - (a[0] + c[0]) / 2)} ${n1(2 * b[1] - (a[1] + c[1]) / 2)} ${n1(c[0])} ${n1(c[1])}`;

  /** Inclina e curva una scritta attorno al suo centro. Ciò che la modifica non dice resta com'era. */
  function piega(s, {angolo, curva} = {}) {
    if (angolo === undefined && curva === undefined) return s;
    const f = formaDi(s), nuova = {...f, angolo: angolo ?? f.angolo, curva: curva ?? f.curva};
    return !s.g && !nuova.angolo && !nuova.curva ? s : {...s, righe: null, dritta: !s.g, g: arco(...capi(centroScritta(s), nuova))};
  }

  /** Porta una scritta a `dimensione` centesimi della misura del disegno. Il centro resta fermo; il nome accanto a una città cresce
      dalla parte opposta al segno. `crescita` è di quanto si sposta il centro a ogni raddoppio. */
  function ingrandisci(s, dimensione = 100) {
    const f = dimensione / 100, crescita = s.tipo === 'citta' && !s.g ? [({inizio: .5, fine: -.5}[s.allinea] ?? 0) * s.w, (s.sale ?? 0) * s.corpo * .75] : [0, 0];
    if (f === 1) return {...s, dimensione, crescita};
    const c = centroScritta(s), w = s.w * f, nuova = {...s, dimensione, crescita, corpo: Math.round(s.corpo * f * 100) / 100, spazio: s.spazio * f};
    if (s.g) nuova.g = s.g.map(p => [c[0] + (p[0] - c[0]) * f, c[1] + (p[1] - c[1]) * f]);
    else Object.assign(nuova, {w, x: s.righe ? s.x : c[0] - w / 2});
    return porta(nuova, [c[0] + crescita[0] * (f - 1), c[1] + crescita[1] * (f - 1)]);
  }

  /** Cerca il posto migliore attorno a una città; null se non c'è. */
  function scriviCitta(c, posti, antica, mondo) {
    const corpo = corpoCitta(c, mondo), w = larghezza(c.nome, corpo), h = corpo * .75, d = antica && c.rango < 2 ? 11 : 7, su = antica && c.rango < 2 ? 20 : 8;
    const p = [[c.x + d, c.y + h / 2], [c.x - d - w, c.y + h / 2], [c.x - w / 2, c.y - su], [c.x - w / 2, c.y + h + 7], [c.x + d - 2, c.y - 5], [c.x + d - 2, c.y + h + 4], [c.x - d + 2 - w, c.y - 5], [c.x - d + 2 - w, c.y + h + 4]]
      .map(([x, y], i) => ({x, y, i, k: posti.costo(posti.riquadro(x, y - h, w, h + 2)) + i * .06})).sort((a, b) => a.k - b.k)[0];
    if (p.k === Infinity) return null;
    posti.occupa(posti.riquadro(p.x, p.y - h, w, h + 2));
    return {chiave: c.chiave, tipo: c.tipo, rango: c.rango, testo: c.nome, x: p.x, y: p.y, w, corpo, spazio: 0, allinea: p.i === 2 || p.i === 3 ? 'centro' : p.i === 1 || p.i > 5 ? 'fine' : 'inizio',
      sale: [.5, .5, 0, 1, 0, 1, 0, 1][p.i]}; // quanta parte dell'altezza sta sotto il punto da cui il nome cresce
  }

  /** Scritta senza un posto trovato dal programma: la colloca l'autore, e parte da un punto vicino all'elemento. */
  function scrittaLibera(e, t, antica) {
    const testo = testoDi(e, antica), corpo = e.tipo === 'citta' ? corpoCitta(e, t.mondo) : {stati: t.mondo ? 10.5 : 17, continenti: 16, mari: 14, catene: 12, boschi: 12.5, laghi: 11, fiumi: 11.5, ignote: 13}[e.tipo];
    const spazio = e.tipo === 'citta' || e.tipo === 'laghi' ? 0 : e.tipo === 'stati' || e.tipo === 'continenti' ? corpo * (antica ? .22 : .32) : 1;
    return {chiave: e.chiave, tipo: e.tipo, rango: e.rango, testo, x: 0, y: 0, w: larghezza(testo, corpo, spazio), corpo, spazio, allinea: 'centro'};
  }
  function vicino(e, t) {
    const celle = e.celle, meta = l => l[l.length >> 1];
    const p = e.tipo === 'citta' ? [e.x, e.y - 12] : e.tipo === 'stati' ? [e.capitale.x, e.capitale.y + 26] : e.tipo === 'catene' ? [meta(e.linea).x, meta(e.linea).y + 30]
      : e.tipo === 'laghi' ? [e.x, e.y + e.r + 9] : e.tipo === 'fiumi' ? meta(e.punti) : celle ? [t.px(meta(celle)), t.py(meta(celle))] : [t.W / 2, t.H / 2];
    return [Math.max(60, Math.min(t.W - 60, p[0])), Math.max(30, Math.min(t.H - 30, p[1]))];
  }

  function trovaNave(t, {costo, riquadro}) {
    let posto = null;
    for (let y = 70; y < t.H - 50; y += 14) for (let x = 60; x < t.W - 60; x += 14) {
      const d = Math.min(t.daTerra[t.cella(x, y)], 120);
      if (posto && d <= posto.d) continue;
      if (costo(riquadro(x - 30, y - 38, 58, 58), i => t.terra(i) ? 99 : 0) < .05) posto = {x, y, d};
    }
    return posto;
  }

  /** Dispone i nomi della geografia del seme. Le modifiche a mano partono da qui, così le altre scritte restano ferme. */
  const disposizioni = new WeakMap();
  function disponi(t, antica) {
    const fatte = disposizioni.get(t) ?? disposizioni.set(t, {}).get(t);
    return fatte[antica] ??= disponiOra(t, antica);
  }
  function disponiOra(t, antica) {
    const {W, H, px, py, cella, mondo} = t, posti = creaPosti(t, antica), {peso, occupa, riquadro, costo} = posti, scritte = new Map(), fisse = [];
    const metti = (e, s) => { scritte.set(e.chiave, {chiave: e.chiave, tipo: e.tipo, testo: testoDi(e, antica), allinea: 'centro', ...s}); };
    const nomina = c => { const s = scriviCitta(c, posti, antica, mondo); if (s) scritte.set(c.chiave, s); };
    t.citta.filter(c => !c.rango).forEach(nomina);

    /** Nome disteso su un'area: cerca il punto con meno ostacoli fra le celle che `vale` accetta. */
    const nomeAmpio = (e, corpi, passo, vale, rif) => {
      const testo = testoDi(e, antica);
      let meglio = null;
      for (const corpo of corpi) {
        const spazio = corpo * (antica ? .22 : .32), w = larghezza(testo, corpo, spazio), h = corpo * .8;
        for (let y = 50; y < H - 30; y += passo[1]) for (let x = 30; x < W - w - 30; x += passo[0]) {
          const m = cella(x + w / 2, y - h / 2);
          if (!vale(m) || !t.terra(m)) continue;
          const k = costo(riquadro(x - 4, y - h - 2, w + 4, h + 6), i => !t.terra(i) ? 2.5 : (!vale(i) ? 1.6 : 0) + (peso[i] >= .7 ? 3 : 0)) + hypot(x + w / 2 - rif.x, y - rif.y) / 900;
          if (!meglio || k < meglio.k) meglio = {k, x, y, w, h, corpo, spazio};
        }
        if (meglio && meglio.k < .75) break;
      }
      if (!meglio || meglio.k === Infinity) return;
      const {x, y, w, h, corpo, spazio} = meglio;
      occupa(riquadro(x - 4, y - h - 2, w + 4, h + 6));
      metti(e, {x, y, w, corpo, spazio});
    };
    for (const c of t.continenti) {
      const sue = new Set(c.celle), m = c.celle.reduce((a, i) => [a[0] + px(i) / c.celle.length, a[1] + py(i) / c.celle.length], [0, 0]);
      nomeAmpio(c, [27, 23, 19, 16], [8, 8], i => sue.has(i), {x: m[0], y: m[1]});
    }
    t.stati.forEach((s, n) => nomeAmpio(s, mondo ? [12, 10.5] : [25, 21, 17], mondo ? [8, 6] : [12, 10], i => t.stato[i] === n, s.capitale));
    // catene montuose, lungo il fianco più libero
    for (const c of t.catene) {
      if (!c.nome) continue;
      let l = c.linea;
      if (l[0].x > l.at(-1).x) l = [...l].reverse();
      let meglio = null;
      for (const corpo of [17, 14, 12]) {
        const w = larghezza(c.nome, corpo, 1.5), passi = Math.ceil(w * 1.06 / 5);
        for (let da = 0; da + Math.min(passi, l.length - 1) < l.length; da += 4) {
          const a = l[da], b = l[Math.min(l.length - 1, da + passi)], d = hypot(b.x - a.x, b.y - a.y), dir = [(b.x - a.x) / d, (b.y - a.y) / d];
          const mezzo = l[Math.min(l.length - 1, da + Math.round(passi / 2))], freccia = (mezzo.x - (a.x + b.x) / 2) * -dir[1] + (mezzo.y - (a.y + b.y) / 2) * dir[0];
          const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, arcuato = Math.max(-w * .16, Math.min(w * .16, freccia));
          for (const scarto of [26, 33, 41, -28, -36, -46]) {
            const q = scarto > 0 ? scarto + corpo * .7 : scarto, O = [cx - dir[1] * q, cy + dir[0] * q];
            const g = arco([O[0] - dir[0] * w * .53, O[1] - dir[1] * w * .53], [O[0] - dir[1] * arcuato, O[1] + dir[0] * arcuato], [O[0] + dir[0] * w * .53, O[1] + dir[1] * w * .53]);
            const k = costo(fascia(g, corpo), i => t.terra(i) ? 0 : .5) + Math.abs(dir[1]) * .15 + Math.abs(scarto) / 400;
            if (!meglio || k < meglio.k) meglio = {k, g, corpo};
          }
        }
        if (meglio && meglio.k < .8) break;
      }
      if (!meglio || meglio.k === Infinity) continue;
      occupa(fascia(meglio.g, meglio.corpo));
      metti(c, {g: meglio.g, corpo: meglio.corpo, spazio: 1.5});
    }
    t.citta.filter(c => c.rango).forEach(nomina);
    const fatti = [];
    t.mari.forEach((m, n) => {
      const testo = testoDi(m, antica);
      let meglio = null;
      for (const corpo of mondo ? [24, 21, 18, 15, 12.5] : n ? [20, 17, 14] : [34, 29, 24, 20, 16]) {
        const spazio = corpo * .18, w = larghezza(testo, corpo, spazio) * 1.04;
        for (let y = 60; y < H - 40; y += 12) for (let x = 30; x < W - w - 30; x += 14) {
          // se comincia ben dentro la terra, o accanto a un altro mare, non serve provarlo
          if (t.terra(cella(x, y)) && t.daMare[cella(x, y)] > corpo || !fatti.every(q => hypot(x + w / 2 - q[0], y - q[1]) > (mondo ? 250 : 380))) continue;
          const g = arco([x, y], [x + w / 2, y - w * .05], [x + w, y]), k = costo(fascia(g, corpo), i => t.terra(i) ? 99 : Math.max(0, 1 - t.daTerra[i] / 40));
          if (k < .35 && (!meglio || k < meglio.k)) meglio = {k, g, corpo, spazio};
        }
        if (meglio) break;
      }
      if (!meglio) return;
      fatti.push(meglio.g[12]);
      occupa(fascia(meglio.g, meglio.corpo));
      metti(m, {g: meglio.g, corpo: meglio.corpo, spazio: meglio.spazio});
    });
    for (const b of t.boschi) {
      const suoi = new Set(b.celle), [nome, resto] = b.nome.split(' di ');
      let meglio = null;
      for (const corpo of [15, 12.5]) for (const righe of [[b.nome], [nome, 'di ' + resto]]) {
        const w = Math.max(...righe.map(x => larghezza(x, corpo, .5))), h = corpo * (righe.length * 1.05 - .2);
        for (let n = 0; n < b.celle.length; n += 7) {
          const x = px(b.celle[n]) - w / 2, y = py(b.celle[n]) - h / 2, k = costo(riquadro(x - 2, y - 2, w + 4, h + 5), i => suoi.has(i) ? -.25 : .5) + (15 - corpo) * .05;
          if (!meglio || k < meglio.k) meglio = {k, x, y, w, h, corpo, righe};
        }
      }
      if (!meglio || meglio.k === Infinity || meglio.k > 1.6) continue;
      const {x, y, w, h, corpo, righe} = meglio;
      occupa(riquadro(x - 2, y - 2, w + 4, h + 5));
      metti(b, {x: x + w / 2, y: y + corpo * .8, w, corpo, spazio: .5, righe});
    }
    for (const l of t.laghi) {
      const w = larghezza(l.nome, 11), p = [[l.x - w / 2, l.y + l.r + 9], [l.x - w / 2, l.y - l.r - 3], [l.x + l.r + 4, l.y + 4], [l.x - l.r - 4 - w, l.y + 4]]
        .map(([x, y], i) => ({x, y, i, k: costo(riquadro(x, y - 8, w, 10))})).sort((a, b) => a.k - b.k)[0];
      if (p.k > 1.5) continue;
      occupa(riquadro(p.x, p.y - 8, w, 10));
      metti(l, {x: p.x, y: p.y, w, corpo: 11, spazio: 0, allinea: ['centro', 'centro', 'inizio', 'fine'][p.i]});
    }
    for (const f of t.fiumi.filter(f => f.nome)) {
      const liscio = T.media(f.punti.map(p => [p[0], p[1]]), 12), corpo = 11.5, w = larghezza(f.nome, corpo, 1.5), n = Math.ceil(w * 1.1 / 4.6);
      let meglio = null;
      for (let da = 2; da + n < liscio.length; da += 3) {
        const l = [liscio[da], liscio[da + (n >> 1)], liscio[da + n]];
        if (l[0][0] > l[2][0]) l.reverse();
        const d = hypot(l[2][0] - l[0][0], l[2][1] - l[0][1]);
        if (d < w * .98) continue;
        const nx = (l[2][1] - l[0][1]) / d, ny = -(l[2][0] - l[0][0]) / d;
        for (const q of [6, -15]) {
          const g = arco(...l.map(p => [p[0] + nx * q, p[1] + ny * q])), k = costo(fascia(g, corpo)) + Math.abs(nx) * .2;
          if (!meglio || k < meglio.k) meglio = {k, g};
        }
      }
      if (!meglio || meglio.k > 1.2) continue;
      occupa(fascia(meglio.g, corpo));
      metti(f, {g: meglio.g, corpo, spazio: 1.5});
    }
    if (mondo) {
      // nomi dei circoli, sul mare e vicino al bordo; terre ignote sul ghiaccio australe
      for (const [testo, lat] of [['Circolo boreale', 66.6], ['Tropico boreale', 23.4], ['Equatore', 0], ['Tropico australe', -23.4], ['Circolo australe', -66.6]]) {
        const w = larghezza(testo, 9, .6), y = O.punto(lat * RAD, 0)[1] - 3, a = O.punto(lat * RAD, -Math.PI)[0];
        let meglio = null;
        for (let x = a + 24; x < W - a - w - 24; x += 6) {
          const k = costo(riquadro(x, y - 7, w, 9), i => t.terra(i) ? 3 : 0) + Math.min(x - a, W - a - w - x) / 900;
          if (!meglio || k < meglio.k) meglio = {k, x};
        }
        if (meglio && meglio.k < 1) { occupa(riquadro(meglio.x, y - 7, w, 9)); fisse.push({tipo: 'reticolo', testo, x: meglio.x, y, w, corpo: 9, spazio: .6}); }
      }
      for (const e of t.ignote) {
        const w = larghezza(e.nome, 13, 3);
        let meglio = null;
        for (let y = O.cy + O.B - 26; y > O.cy + O.B - 60; y -= 4) for (let x = O.cx - O.B; x < O.cx + O.B - w; x += 10) {
          const k = costo(riquadro(x, y - 11, w, 14), i => t.ghiacci[i] > 0 ? 0 : 3) + Math.abs(x + w / 2 - O.cx) / 2000;
          if (k < .5 && (!meglio || k < meglio.k)) meglio = {k, x, y};
        }
        if (meglio) metti(e, {x: meglio.x, y: meglio.y, w, corpo: 13, spazio: 3});
      }
    }
    return {scritte, fisse, nave: antica && trovaNave(t, posti)};
  }

  /** Applica alla disposizione del seme nomi e posti cambiati a mano. */
  function sistema(t, base, posti, antica) {
    const scritte = [], cerca = [];
    for (const e of T.TIPI.flatMap(tipo => t[tipo])) {
      if (!e.chiave || !e.nome.trim()) continue;
      const dove = e.modifica?.scritta, di = base.scritte.get(e.chiave), testo = testoDi(e, antica);
      if (e.tipo === 'citta' && !dove && (e.spostata || !di)) { cerca.push(e); continue; }
      if (!di && !dove) continue;
      let s = di && di.rango === e.rango ? di : scrittaLibera(e, t, antica);
      if (testo !== s.testo) s = rinomina(s, testo);
      s = piega(ingrandisci(s, e.modifica?.dimensione), e.modifica);
      if (dove) s = {...porta(s, e.tipo === 'citta' ? [e.x + dove[0], e.y + dove[1]] : dove), crescita: [0, 0]};
      scritte.push(s);
      posti.occupa(areaScritta(s, posti));
    }
    for (const s of base.fisse) { scritte.push(s); posti.occupa(areaScritta(s, posti)); }
    for (const c of cerca) {
      // una città spostata a mano tiene il suo nome anche dove non c'è spazio
      const s = scriviCitta(c, posti, antica, t.mondo) ?? (c.spostata ? scrittaLibera(c, t, antica) : null);
      if (!s) continue;
      const messa = piega(ingrandisci(s.x || s.y ? s : {...porta(s, [c.x + 11 + s.w / 2, c.y + 4]), allinea: 'inizio', sale: .5}, c.modifica?.dimensione), c.modifica);
      scritte.push(messa);
      if (messa.dimensione !== 100) posti.occupa(areaScritta(messa, posti));
    }
    return scritte;
  }

  /* ---------- planisfero ---------- */

  const W0 = 1200, O = T.Ovale;
  const ovale = d => `M${O.cx - O.B} ${O.cy - O.B - d}H${O.cx + O.B}a${O.B + d} ${O.B + d} 0 0 1 0 ${2 * (O.B + d)}H${O.cx - O.B}a${O.B + d} ${O.B + d} 0 0 1 0 ${-2 * (O.B + d)}Z`;
  const parallelo = lat => { const a = O.punto(lat * RAD, -Math.PI), b = O.punto(lat * RAD, Math.PI); return `M${n1(a[0])} ${n1(a[1])}H${n1(b[0])}`; };

  function reticolo(st, antica) {
    let fine = '', forte = '';
    for (let lon = -150; lon <= 150; lon += 30) fine += linea(Array.from({length: 37}, (_, i) => O.punto((i * 5 - 90) * RAD, lon * RAD)));
    for (const lat of [-60, -30, 30, 60]) fine += parallelo(lat);
    for (const lat of [-66.6, -23.4, 23.4, 66.6]) forte += parallelo(lat);
    const c = antica ? st.rosso : st.inchiostro, o = antica ? .5 : .32;
    return `<g fill="none" stroke="${c}"><path d="${fine}" stroke-width=".55" stroke-opacity="${o * .85}"/><path d="${forte}" stroke-width=".8" stroke-opacity="${o}" stroke-dasharray="7 3 1.5 3"/><path d="${parallelo(0)}" stroke-width="1.3" stroke-opacity="${o * 1.25}"/></g>`;
  }

  /** Bordo graduato dell'ovale: una tacca ogni dieci gradi, numeri ogni trenta. */
  function bordoOvale(st, antica) {
    const punto = (lato, lat, d) => { const a = lat * RAD; return [O.cx + lato * (O.B + (O.B + d) * Math.sqrt(1 - quad(a / (Math.PI / 2)))), O.cy - (O.B + d) * a / (Math.PI / 2)]; };
    let d = '', testi = '';
    if (antica) {
      for (const lato of [-1, 1]) for (let lat = -90, i = 0; lat < 90; lat += 10, i++) {
        if ((i + (lato > 0)) % 2) continue;
        const l = Array.from({length: 11}, (_, j) => lat + j);
        d += chiusa([...l.map(g => punto(lato, g, 3)), ...l.reverse().map(g => punto(lato, g, 9))]);
      }
      for (let i = 0; i < 18; i += 2) { const w = O.B / 9; d += `M${n1(O.cx - O.B + i * w)} ${O.cy - O.B - 9}h${n1(w)}v6h${n1(-w)}zM${n1(O.cx - O.B + (i + 1) * w)} ${O.cy + O.B + 3}h${n1(w)}v6h${n1(-w)}z`; }
    }
    for (const lato of [-1, 1]) for (const lat of [-60, -30, 0, 30, 60]) { const q = punto(lato, lat, antica ? 15 : 10); testi += `<text x="${n1(q[0])}" y="${n1(q[1] + 3)}" font-size="9" text-anchor="${lato < 0 ? 'end' : 'start'}">${Math.abs(lat)}°</text>`; }
    const giri = antica ? [[0, 1.4], [3, .7], [9, .7], [12, 1.6]] : [[0, 1.8], [5, .7]];
    return `<path d="${ovale(antica ? 12 : 5)}${ovale(0)}" fill="${st.carta}" fill-rule="evenodd"/><path d="${d}" fill="${st.inchiostro}"/>${giri.map(([g, w]) => `<path d="${ovale(g)}" fill="none" stroke="${st.inchiostro}" stroke-width="${w}"/>`).join('')}${testi}`;
  }

  /** Sole, luna e sfera armillare negli angoli liberi. */
  function astri(st) {
    const tondo = (x, y, dentro) => `<g transform="translate(${x} ${y})" stroke="${st.inchiostro}" stroke-width=".9" stroke-linejoin="round" stroke-linecap="round" fill="none"><circle r="46" fill="#efdfb4" stroke-width="1.6"/><circle r="42.5" stroke="${st.rosso}" stroke-width=".8"/>${dentro}</g>`;
    const volto = `<path d="M-8-4q3-3 6 0M2-4q3-3 6 0M0-3v6q-2 1-2.5 0M-5 7.5q5 3.5 10 0"/><path d="M-5-2.2h.1M5-2.2h.1" stroke-width="2.2"/>`;
    let raggi = '';
    for (let k = 0; k < 16; k++) {
      const a = k * Math.PI / 8, p = (b, l) => `${n1(sin(a + b) * l)} ${n1(-cos(a + b) * l)}`;
      raggi += k % 2 ? `<path d="M${p(-.13, 17)}Q${p(-.22, 26)} ${p(0, 29)}T${p(.06, 37)}Q${p(.2, 27)} ${p(.13, 17)}Z" fill="${st.rosso}"/>` : `<path d="M${p(-.19, 17)}L${p(0, 39)}L${p(.19, 17)}Z" fill="#d9a129"/>`;
    }
    const stelle = [[24, -18, 4.5], [30, 4, 3.5], [20, 24, 4], [-29, -21, 3], [-32, 15, 3]].map(([x, y, l]) => `<path d="M${Array.from({length: 10}, (_, i) => { const q = i % 2 ? l * .42 : l, a = i * Math.PI / 5; return `${n1(x + sin(a) * q)} ${n1(y - cos(a) * q)}`; }).join('L')}Z" fill="#d9a129" stroke-width=".6"/>`).join('');
    const sfera = `<circle r="29"/><circle r="26.5"/><ellipse rx="28" ry="7"/><ellipse rx="28" ry="9.5"/><ellipse rx="9" ry="28" transform="rotate(23)"/><ellipse rx="28" ry="6" transform="rotate(-23)" stroke="${st.rosso}" stroke-width="1.8"/><path d="M-25-13q25 9 50 0M-25 13q25 9 50 0M-13-37L13 37" stroke-width=".7"/><circle r="4" fill="${st.rosso}"/><path d="M-3 29L-5 37H5L3 29" fill="${st.inchiostro}"/>`;
    return tondo(94, 92, `${raggi}<circle r="17" fill="#e6bd55"/>${volto}`)
      + tondo(W0 - 94, 92, `${stelle}<path d="M6-28A28 28 0 1 0 6 28Q-9 20-6 8L-1 5-5 2Q-9-16 6-28Z" fill="#f4ead0"/><path d="M-13-5q3-3 6 0M-11 11q3 2.5 6 .5"/><path d="M-10-2.6h.1" stroke-width="2"/>`)
      + tondo(W0 - 94, 756, sfera);
  }

  /* ---------- figure comuni agli stili ---------- */

  /** Il contorno di ciò che nel campo è positivo; `volte` ammorbidisce le maschere a gradino. */
  function sagoma(t, campo, volte) {
    let c = campo;
    for (let k = 0; k < volte; k++) {
      const prima = c, {NX, N} = t;
      c = prima.slice();
      for (let i = NX; i < N - NX; i++) c[i] = (prima[i] * 2 + prima[i - 1] + prima[i + 1] + prima[i - NX] + prima[i + NX]) / 6;
    }
    return t.contorni(c).map(l => chiusa(ammorbidisci(l))).join('');
  }

  /** I confini degli stati. Con più di cinque stati due vicini non devono avere la stessa tinta. */
  function sagomeStati(t) {
    const {N, mondo} = t, tinte = t.stati.map((_, n) => n % 5);
    if (mondo) {
      const vicini = t.stati.map(() => new Set());
      for (let i = 0; i < N; i++) for (const d of [1, 2, 3, t.NX, 2 * t.NX, 3 * t.NX]) { const a = t.stato[i], b = t.stato[i + d]; if (a >= 0 && b >= 0 && a !== b && t.terra(i) && t.terra(i + d)) { vicini[a].add(b); vicini[b].add(a); } }
      const usi = [0, 0, 0, 0, 0];
      tinte.forEach((_, n) => {
        const scontri = k => [...vicini[n]].filter(v => v < n && tinte[v] === k).length;
        tinte[n] = [0, 1, 2, 3, 4].sort((a, b) => scontri(a) - scontri(b) || usi[a] - usi[b])[0];
        usi[tinte[n]]++;
      });
    }
    return t.stati.map((_, n) => ({d: sagoma(t, T.riempi(i => t.stato[i] === n ? .5 : -.5), 2), tinta: tinte[n]}));
  }

  /** I fiumi, più larghi verso la foce. */
  function corsi(t, massimo) {
    let corsi = '';
    const {mondo} = t;
    for (const f of t.fiumi) {
      const l = f.punti, grosso = p => Math.min(massimo, .55 + Math.sqrt(p[2]) * .034), sinistra = [], des = [];
      l.forEach((p, i) => {
        const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], m = hypot(b[0] - a[0], b[1] - a[1]) || 1, g = grosso(p) * (mondo ? .7 : 1) / 2 * Math.min(1, .35 + (l.length - 1 - i) / 12);
        sinistra.push([p[0] + (b[1] - a[1]) / m * g, p[1] - (b[0] - a[0]) / m * g]); des.push([p[0] - (b[1] - a[1]) / m * g, p[1] + (b[0] - a[0]) / m * g]);
      });
      corsi += chiusa([...sinistra, ...des.reverse()]);
    }
    return corsi;
  }

  function disegnaFuturo(t, st, terra, testi, defs) {
    const {W, H, mondo} = t, stile = 'futura', titolo = t.titolo.toUpperCase();
    const s = Futuro.scena(t, {n1, linea, chiusa, larghezza, ovale, terra, titolo, titoloSicuro: esc(titolo), chiaveTitolo: esc(`titolo/${t.titoloOriginale}`),
      sagoma: (campo, volte) => sagoma(t, campo, volte), corsi: massimo => corsi(t, massimo), confini: sagomeStati(t), lago: l => chiusa(ammorbidisci(l.punti))});
    const citta = t.citta.map(c => `<g data-k="${esc(c.chiave)}" data-punto="">${mondo ? `<g transform="translate(${n1(c.x)} ${n1(c.y)}) scale(.75) translate(${n1(-c.x)} ${n1(-c.y)})">${Futuro.simbolo(c, n1)}</g>` : Futuro.simbolo(c, n1)}</g>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mappa di ${esc(t.titolo)}, stile ${st.nome}" class="${stile}">
<style>.${stile} text{font-family:${st.font};fill:${st.inchiostro};paint-order:stroke;stroke-linejoin:round;font-style:normal}.${stile} text[fill="${st.rosso}"]{fill:${st.rosso}}.${stile} text[font-style]{fill:#8fdcf0}</style>
<defs><clipPath id="terra-${stile}"><path d="${terra}"/></clipPath><clipPath id="foglio-${stile}"><rect width="${W}" height="${H}"/></clipPath>${defs.join('')}${s.defs.join('')}</defs>
<g clip-path="url(#foglio-${stile})"><rect width="${W}" height="${H}" fill="${st.carta}"/>${s.cielo}<g${mondo ? ` clip-path="url(#ovale-${stile})"` : ''}>${s.sotto.join('\n')}</g>
<g>${citta}</g>${s.sopra.join('\n')}<g>${testi.join('\n')}</g>${s.cornice}</g></svg>`;
  }

  /* ---------- mappa ---------- */

  /** Disegna `t`, che può venire da Terreno.applica. `elementi` descrive ciò che ha un nome, dove si trova e la forma della scritta. */
  function disegna(t, stile, opzioni = {}) {
    const st = STILI[stile], antica = stile === 'antica', {W, H, P, N, px, py, cella} = t, r = T.creaCaso(`${t.seme}/${stile}`);
    const nomi = opzioni.nomi !== false, mano = (x, y) => T.creaCaso(`${stile}/${n1(x)}/${n1(y)}`); // ogni figura ha il suo tratto, che non cambia se cambiano le altre
    const coste = t.contorni(t.campo).map(ammorbidisci), terra = coste.map(chiusa).join('');
    const sotto = [], sopra = [], defs = [], {mondo, scala: sc} = t;
    if (mondo) defs.push(`<clipPath id="ovale-${stile}"><path d="${ovale(0)}"/></clipPath>`);

    /* ----- nomi ----- */
    const posti = creaPosti(t, antica), base = disponi(t.origine ?? t, antica), {costo, riquadro, libero} = posti, scritte = nomi ? sistema(t, base, posti, antica) : [];
    const alone = antica ? `stroke="${st.carta}" stroke-opacity=".75"` : `stroke="${st.carta}"`;
    const testi = scritte.map((s, n) => {
      const rosso = s.tipo === 'continenti' || s.tipo === 'stati' && !mondo, dritto = s.tipo === 'citta' || s.tipo === 'stati' || s.tipo === 'continenti';
      const attributi = `${s.chiave ? `data-k="${esc(s.chiave)}" ` : ''}font-size="${s.corpo}" ${alone} stroke-width="${n1(2 + s.corpo * .09)}"${s.spazio ? ` letter-spacing="${n1(s.spazio)}"` : ''}${rosso ? ` fill="${st.rosso}"` : s.tipo === 'fiumi' && antica ? ' fill="#3f5a66"' : ''}${dritto ? '' : ' font-style="italic"'}${s.rango === 0 ? ' font-weight="bold"' : ''}`;
      if (s.righe) return `<text ${attributi} text-anchor="middle">${s.righe.map((riga, i) => `<tspan x="${n1(s.x)}" y="${n1(s.y + i * s.corpo * 1.05)}">${esc(riga)}</tspan>`).join('')}</text>`;
      if (!s.g) return `<text x="${n1(s.x)}" y="${n1(s.y)}" ${attributi}>${esc(s.testo)}</text>`;
      const id = `via-${stile}-${n}`;
      defs.push(`<path id="${id}" d="${tracciato(s.g[0], centroScritta(s), s.g.at(-1))}"/>`);
      return `<text ${attributi}><textPath href="#${id}" startOffset="50%" text-anchor="middle">${esc(s.testo)}</textPath></text>`;
    });
    const poste = new Map(scritte.filter(s => s.chiave).map(s => [s.chiave, s]));
    const elementi = T.TIPI.flatMap(tipo => t[tipo]).filter(e => e.chiave).map(e => {
      const i = e.tipo === 'citta' ? e.i : -1, s = poste.get(e.chiave);
      return {chiave: e.chiave, tipo: e.tipo, nome: e.nome, originale: e.originale, centro: s ? centroScritta(s) : null, forma: s ? {...formaDi(s), dritta: s.dritta ?? !s.g, dimensione: s.dimensione, crescita: s.crescita} : null, vicino: vicino(e, t), rango: e.rango, aggiunta: e.aggiunta === true,
        punto: i < 0 ? null : [e.x, e.y], avviso: i < 0 ? null : !t.terra(i) ? 'mare' : t.lago[i] ? 'lago' : null};
    });
    elementi.unshift({chiave: `titolo/${t.titoloOriginale}`, tipo: 'titolo', nome: t.titolo, originale: t.titoloOriginale, centro: null, forma: null, vicino: null, punto: null, avviso: null});

    const esito = {elementi, senzaPosto: nomi ? elementi.filter(e => e.vicino && e.nome.trim() && !e.centro).map(e => e.nome) : [], scritte: scritte.length};
    if (stile === 'futura') return {svg: disegnaFuturo(t, st, terra, testi, defs), ...esito, monti: 0, figure: 0};

    /* ----- mare e coste ----- */
    if (antica) {
      const {x, y} = t.rosa;
      if (mondo) sotto.push(`<path d="${ovale(0)}" fill="#cbc7a4"/>`);
      let rombi = '';
      if (!mondo) for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; rombi += `M${n1(x)} ${n1(y)}L${n1(x + cos(a) * 1600)} ${n1(y + sin(a) * 1600)}`; }
      if (!mondo) sotto.push(`<path d="${rombi}" stroke="${st.rosso}" stroke-width=".5" stroke-opacity=".28" fill="none"/>`);
      // tratteggio orizzontale d'incisione lungo la costa
      let tratti = '';
      for (let Y = 2; Y < H; Y += 3.2) for (let X = 0, da = null; X <= W + 2; X += 2) {
        const i = cella(X, Y), vicino = X <= W && !t.terra(i) && t.daTerra[i] < (11 + 9 * t.rumore(X / 26, Y / 9 + 200)) * sc;
        if (vicino && da === null) da = X;
        if (!vicino && da !== null) { if (X - da > 3) tratti += `M${n1(da - 3)} ${n1(Y + r.tra(-.3, .3))}H${n1(X + 1)}`; da = null; }
      }
      sotto.push(`<path d="${terra}" fill="none" stroke="#7d9a9a" stroke-width="${44 * sc}" stroke-opacity=".16"/><path d="${terra}" fill="none" stroke="#7d9a9a" stroke-width="${22 * sc}" stroke-opacity=".22"/><path d="${tratti}" stroke="${st.inchiostro}" stroke-width=".65" stroke-opacity=".75" fill="none"/>`);
    } else for (const [d, s] of mondo ? [[10.5, .4], [6.8, .5], [3.5, .6]] : [[23, .45], [15.5, .55], [9.5, .65], [4.8, .8]]) sotto.push(`<path d="${terra}" fill="none" stroke="${st.inchiostro}" stroke-width="${d * 2 + s}" stroke-linejoin="round"/><path d="${terra}" fill="none" stroke="${st.mare}" stroke-width="${d * 2 - s}" stroke-linejoin="round"/>`);
    sotto.push(`<path d="${terra}" fill="${st.carta}" stroke="${st.inchiostro}" stroke-width="${(antica ? 1.5 : 1.7) * (mondo ? .8 : 1)}" stroke-linejoin="round"/>`);

    /* ----- confini ----- */
    if (antica) sagomeStati(t).forEach((s, n) => {
      const {d} = s, id = `stato-${n}`;
      defs.push(`<clipPath id="${id}"><path d="${d}"/></clipPath>`);
      const tinta = TINTE[s.tinta];
      sotto.push(`<g clip-path="url(#terra-${stile})"><g clip-path="url(#${id})"><path d="${d}" fill="${tinta}" fill-opacity=".1" stroke="${tinta}" stroke-width="${22 * sc}" stroke-opacity=".16"/><path d="${d}" fill="none" stroke="${tinta}" stroke-width="${9 * sc}" stroke-opacity=".3"/><path d="${terra}" fill="none" stroke="${tinta}" stroke-width="${10 * sc}" stroke-opacity=".28"/></g><path d="${d}" fill="none" stroke="${st.inchiostro}" stroke-width="1" stroke-dasharray="1.5 3.5" stroke-linecap="round"/></g>`);
    });

    if (mondo) {
      const gelo = t.contorni(t.ghiacci).map(l => chiusa(ammorbidisci(l))).join('');
      sotto.push(`<g clip-path="url(#terra-${stile})"><path d="${gelo}" fill="${antica ? '#efe9d6' : '#faf6ea'}" stroke="${st.inchiostro}" stroke-width=".7" stroke-dasharray="2 2.5"/></g>`, reticolo(st, antica));
    }

    /* ----- acque ----- */
    sotto.push(`<g clip-path="url(#terra-${stile})"><path d="${corsi(t, antica ? 4 : 3.4)}" fill="${antica ? '#56737a' : st.inchiostro}"/></g>`);
    for (const l of t.laghi) {
      const d = chiusa(ammorbidisci(l.punti)), id = `lago-${n1(l.x)}-${n1(l.y)}-${stile}`;
      let righe = '';
      for (let y = l.y - l.r * 1.5; y < l.y + l.r * 1.5; y += 3) righe += `M${n1(l.x - l.r * 2)} ${n1(y)}H${n1(l.x + l.r * 2)}`;
      defs.push(`<clipPath id="${id}"><path d="${d}"/></clipPath>`);
      sotto.push(`<path d="${d}" fill="${antica ? '#b9c3ad' : st.mare}" stroke="${st.inchiostro}" stroke-width="1.3"/><path clip-path="url(#${id})" d="${righe}" stroke="${st.inchiostro}" stroke-width=".5" stroke-opacity=".7"/>`);
    }

    /* ----- strade ----- */
    for (const l of t.strade) sotto.push(antica ? `<path d="${linea(l)}" fill="none" stroke="${st.strada}" stroke-width="1.1" stroke-dasharray="5 2.5"/>`
      : `<path d="${linea(l)}" fill="none" stroke="${st.strada}" stroke-width="1.2" stroke-dasharray="6 3"/>`);

    /* ----- rilievi e vegetazione: dall'alto in basso, chi sta davanti copre ----- */
    const figure = [], monti = [];
    const metti = (x, y, s) => {
      const i = cella(x, y);
      if (!t.terra(i) || t.daMare[i] < 7 || t.lago[i] || !libero(x, y) || !libero(x, y - s * .7) || !libero(x - s * .5, y) || !libero(x + s * .5, y)) return;
      if (t.citta.some(c => Math.abs(c.x - x) < s * .7 + 5 && y > c.y - 6 && y - s < c.y + 4) || monti.some(m => hypot(m[0] - x, (m[1] - y) * 1.5) < (m[2] + s) * .4)) return;
      monti.push([x, y, s]);
    };
    const taglia = (antica ? 28 : 34) * sc;
    for (const c of t.catene) for (const l of [c.linea, ...c.rami]) {
      for (let i = 0; i < l.length; i += mondo ? 3 : 4) metti(l[i].x + r.tra(-2, 2), l[i].y + 9 * l[i].f + r.tra(-2, 2), taglia * l[i].f * r.tra(.9, 1.15));
      for (let i = 1; i < l.length; i += mondo ? 2 : 3) for (const lato of [1, -1]) {
        const d = taglia * l[i].f * r.tra(.5, .85) * lato;
        if (r() < .7) metti(l[i].x - sin(l[i].a) * d, l[i].y + 6 + cos(l[i].a) * d, taglia * l[i].f * r.tra(.4, .62));
      }
    }
    for (const [x, y, s] of monti) figure.push([y, (antica ? monteAntico : monteTolkien)(x, y, s, mano(x, y))]);
    const copre = (x, y) => monti.some(m => Math.abs(m[0] - x) < m[2] * .8 + 3 && y > m[1] - m[2] * 1.1 - 2 && y < m[1] + 5);
    const passo = (antica ? 7.4 : 7) * (mondo ? .75 : 1);
    for (let Y = 8; Y < H; Y += passo * .78) for (let X = 4 + (Math.round(Y / passo) % 2) * passo / 2; X < W; X += passo) {
      const x = X + r.tra(-1.8, 1.8), y = Y + r.tra(-1.4, 1.4), i = cella(x, y);
      if (t.bosco[i] && !t.fiume[i] && libero(x, y) && libero(x, y - 5) && !copre(x, y) && t.strade.every(l => l.every(p => Math.abs(p[0] - x) + Math.abs(p[1] - y + 3) > 6))) { const m = mano(x, y); figure.push([y, albero(x, y, m.tra(7.5, 9.5) * (mondo ? .72 : 1), m, antica)]); }
    }
    for (let Y = 14; Y < H; Y += 15) for (let X = 10; X < W; X += 24) {
      const x = X + r.tra(-9, 9), y = Y + r.tra(-6, 6), s = r.tra(6, 9), i = cella(x, y);
      if (t.colle(i) && r() < .62 && [-s, 0, s].every(d => libero(x + d, y) && libero(x + d, y - 6) && !t.fiume[cella(x + d, y)] && !copre(x + d, y) && !copre(x + d, y - 7))) figure.push([y, colle(x, y, s, mano(x, y), antica)]);
    }
    let ciuffi = '';
    for (let Y = 6; Y < H; Y += 7) for (let X = 6; X < W; X += 11) {
      const x = X + r.tra(-3, 3), y = Y + r.tra(-1, 1), i = cella(x, y);
      if (t.palude[i] && libero(x, y)) ciuffi += mano(x, y)() < .5 ? `M${n1(x - 4)} ${n1(y)}h8` : `M${n1(x - 3.5)} ${n1(y)}h7M${n1(x)} ${n1(y)}v-4.5M${n1(x - 1)} ${n1(y)}l-1.8-3.6M${n1(x + 1)} ${n1(y)}l1.8-3.6`;
    }
    if (ciuffi) figure.push([0, `<path class="o" d="${ciuffi}"/>`]);
    figure.sort((a, b) => a[0] - b[0]);

    /* ----- titolo, scala, cornice ----- */
    const k = t.cartiglio, cx = k.x + k.w / 2, tit = t.titolo.toUpperCase(), corpoTit = Math.min(antica ? 31 : 36, 31 * 215 / larghezza(tit, 31, 4));
    const scala = (y, lungo = 150) => `<g stroke="${st.inchiostro}" stroke-width=".8">${[0, 1, 2, 3].map(j => `<rect x="${n1(cx - lungo / 2 + j * lungo / 4)}" y="${y}" width="${lungo / 4}" height="4" fill="${j % 2 ? st.carta : st.inchiostro}"/>`).join('')}</g>${[0, 1, 2].map(j => `<text x="${n1(cx - lungo / 2 + j * lungo / 2)}" y="${y + 15}" font-size="10" text-anchor="middle">${j * 50}${j === 2 ? ' leghe' : ''}</text>`).join('')}`;
    if (mondo) {
      const corpo = Math.min(38, 38 * 400 / larghezza(tit, 38, 8)), sopraTit = antica ? 'Nuova descrizione di tutto il mondo di' : '';
      sopra.push(`${sopraTit && `<text x="${cx}" y="58" font-size="15" font-style="italic" text-anchor="middle">${sopraTit}</text>`}<text x="${cx}" y="${antica ? 103 : 96}" font-size="${n1(corpo)}" letter-spacing="8" text-anchor="middle" fill="${st.rosso}" data-k="${esc(`titolo/${t.titoloOriginale}`)}">${esc(tit)}</text><path d="M${cx - 190} ${antica ? 122 : 116}H${cx - 14}M${cx + 14} ${antica ? 122 : 116}H${cx + 190}" stroke="${st.inchiostro}" stroke-width=".9"/><path d="M${cx} ${antica ? 117 : 111}l5 5-5 5-5-5z" fill="${st.rosso}"/>`, bordoOvale(st, antica), antica ? astri(st) : '');
    } else if (antica) {
      const a = k.x + 8, b = k.y + 8, w = k.w - 16, h = k.h - 16;
      sopra.push(`<path d="M${a + 12} ${b}H${a + w - 12}q0 12 12 12V${b + h - 12}q-12 0-12 12H${a + 12}q0-12-12-12V${b + 12}q12 0 12-12Z" fill="#efdfb4" stroke="${st.inchiostro}" stroke-width="2"/><path d="M${a + 17} ${b + 5}H${a + w - 17}q2 10 12 12V${b + h - 17}q-10 2-12 12H${a + 17}q-2-10-12-12V${b + 17}q10-2 12-12Z" fill="none" stroke="${st.rosso}" stroke-width=".9"/>
<text x="${cx}" y="${b + 24}" font-size="12" font-style="italic" text-anchor="middle">Nuova descrizione delle terre di</text><text x="${cx}" y="${b + 56}" font-size="${n1(corpoTit)}" letter-spacing="4" text-anchor="middle" fill="${st.rosso}" data-k="${esc(`titolo/${t.titoloOriginale}`)}">${esc(tit)}</text>${scala(b + 69)}`);
    } else sopra.push(`<rect x="${k.x + 8}" y="${k.y + 8}" width="${k.w - 16}" height="${k.h - 16}" fill="${st.carta}" stroke="${st.inchiostro}" stroke-width="1.6"/><rect x="${k.x + 12}" y="${k.y + 12}" width="${k.w - 24}" height="${k.h - 24}" fill="none" stroke="${st.inchiostro}" stroke-width=".6"/>
<text x="${cx}" y="${k.y + 56}" font-size="${n1(corpoTit)}" letter-spacing="4" text-anchor="middle" fill="${st.rosso}" data-k="${esc(`titolo/${t.titoloOriginale}`)}">${esc(tit)}</text><path d="M${cx - 70} ${k.y + 68}H${cx + 70}" stroke="${st.inchiostro}" stroke-width=".7"/>${scala(k.y + 80)}`);
    sopra.push(rosa(t.rosa.x, t.rosa.y, t.rosa.r, st, antica));
    if (antica) {
      const b = base.nave, posto = b && costo(riquadro(b.x - 30, b.y - 38, 58, 58)) < .05 ? b : trovaNave(t, posti);
      if (posto) sopra.push(nave(posto.x, posto.y, st));
    }
    let cornice;
    if (antica) {
      let tacche = '';
      const q = (x, y, w, h, i) => { if (i % 2) tacche += `M${n1(x)} ${n1(y)}h${n1(w)}v${h}h${n1(-w)}z`; }, a = (W - 24) / 24, b = (H - 24) / 16;
      for (let i = 0; i < 24; i++) { q(12 + i * a, 6, a, 6, i); q(12 + i * a, H - 12, a, 6, i + 1); }
      let lati = '';
      for (let i = 0; i < 16; i++) { if (i % 2) lati += `M6 ${n1(12 + i * b)}h6v${n1(b)}h-6z`; else lati += `M${W - 12} ${n1(12 + i * b)}h6v${n1(b)}h-6z`; }
      cornice = `<path d="M0 0H${W}V${H}H0ZM12 12V${H - 12}H${W - 12}V12Z" fill="${st.carta}"/><path d="${tacche}${lati}" fill="${st.inchiostro}"/><path d="M6 6H${W - 6}V${H - 6}H6ZM12 12H${W - 12}V${H - 12}H12ZM17 17H${W - 17}V${H - 17}H17Z" fill="none" stroke="${st.inchiostro}" stroke-width="1"/>`;
    } else cornice = `<path d="M0 0H${W}V${H}H0ZM12 12V${H - 12}H${W - 12}V12Z" fill="${st.carta}"/><path d="M12 12H${W - 12}V${H - 12}H12Z" fill="none" stroke="${st.inchiostro}" stroke-width="2"/><path d="M7 7H${W - 7}V${H - 7}H7Z" fill="none" stroke="${st.inchiostro}" stroke-width=".7"/>`;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mappa di ${esc(t.titolo)}, stile ${st.nome}" class="${stile}">
<style>.${stile} text{font-family:${st.font};fill:${st.inchiostro};paint-order:stroke;stroke-linejoin:round}.${stile} text[fill="${st.rosso}"]{fill:${st.rosso}}.${stile} text[fill="#3f5a66"]{fill:#3f5a66}
.${stile} .f path{stroke:${st.inchiostro};stroke-linecap:round;stroke-linejoin:round;fill:none}.${stile} .f .m{fill:${st.monte};stroke:none}.${stile} .f .t{stroke-width:${antica ? .9 : 1.05}}.${stile} .f .o{stroke-width:${antica ? .55 : .65}}.${stile} .f .a{fill:${antica ? '#a3a566' : st.monte};stroke-width:.75}.${stile} .f .w{fill:#7a5426;fill-opacity:.38;stroke:none}.${stile} .fuso{mix-blend-mode:multiply}</style>
<defs><clipPath id="terra-${stile}"><path d="${terra}"/></clipPath><clipPath id="foglio-${stile}"><rect width="${W}" height="${H}"/></clipPath>
<filter id="mano-${stile}" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="${st.ruvido * 2}" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="carta-${stile}" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency=".006 .008" numOctaves="5" seed="9" result="a"/><feColorMatrix in="a" values="0 0 0 0 .42  0 0 0 0 .27  0 0 0 0 .1  0 ${antica ? 3.2 : 2.2} 0 0 ${antica ? -1.25 : -.85}" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .12  0 0 .9 0 -.3" result="c"/><feMerge><feMergeNode in="b"/><feMergeNode in="c"/></feMerge></filter>
<radialGradient id="bordo-${stile}" r=".72"><stop offset=".62" stop-color="#6b4217" stop-opacity="0"/><stop offset="1" stop-color="#6b4217" stop-opacity="${antica ? .42 : .14}"/></radialGradient>${defs.join('')}</defs>
<g clip-path="url(#foglio-${stile})"><rect width="${W}" height="${H}" fill="${mondo ? st.carta : st.mare}"/><g filter="url(#mano-${stile})"${mondo ? ` clip-path="url(#ovale-${stile})"` : ''}>${sotto.join('\n')}<g class="f">${figure.map(f => f[1]).join('')}</g></g>
<g>${t.citta.map(c => `<g data-k="${esc(c.chiave)}" data-punto="">${mondo ? `<g transform="translate(${n1(c.x)} ${n1(c.y)}) scale(.72) translate(${n1(-c.x)} ${n1(-c.y)})">${centro(c, st, antica)}</g>` : centro(c, st, antica)}</g>`).join('')}</g>${sopra.join('\n')}<g>${testi.join('\n')}</g>${cornice}
<g class="fuso" pointer-events="none"><rect width="${W}" height="${H}" filter="url(#carta-${stile})" opacity="${st.macchia}"/><rect width="${W}" height="${H}" fill="url(#bordo-${stile})"/></g></g></svg>`;
    return {svg, ...esito, monti: monti.length, figure: figure.length};
  }

  return {disegna, STILI, /** La linea di base di una scritta, per mostrarla mentre cambia forma. */ linea: (centro, forma) => tracciato(...capi(centro, forma))};
})();

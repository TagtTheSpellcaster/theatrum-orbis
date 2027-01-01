// Motore: lo stile fantascientifico, una scansione vista su uno schermo di bordo. Restituisce pezzi di SVG per disegno.js.
import {Calcolo} from './calcolo.js';
import {Terreno} from './terreno.js';

export const Futuro = (() => {
  const {sin, cos, quad} = Calcolo, O = Terreno.Ovale, RAD = Math.PI / 180;
  const STILE = {
    nome: 'Fantascientifica', carta: '#06121d', mare: '#071a2a', inchiostro: '#d5f1fb', rosso: '#ffb653', strada: '#ffb653', luce: '#58dcf5', terra: '#0f3040', bosco: '#57d99a', gelo: '#dff6ff',
    font: "Bahnschrift,'DIN Alternate','Avenir Next Condensed','Roboto Condensed','Segoe UI',system-ui,sans-serif",
  };
  const TINTE = ['#3fa7ff', '#a487ff', '#2fd6b5', '#ff8f6b', '#e5d35a'];
  const st = STILE;

  /** Linee che brillano: più tratti larghi e trasparenti sotto uno sottile. Costano meno di un filtro. */
  const luminosa = (d, colore, spessore, alone = 1) => [[9, .07], [4.5, .14], [0, 1]].map(([l, o]) => `<path d="${d}" fill="none" stroke="${colore}" stroke-width="${spessore + l * alone}" stroke-opacity="${o}" stroke-linejoin="round"/>`).join('');

  function simbolo(c, n1) {
    const {x, y, rango} = c, rombo = r => `M${n1(x)} ${n1(y - r)}l${r} ${r}l${-r} ${r}l${-r} ${-r}z`;
    if (rango === 2) return `<path d="M${n1(x - 2.2)} ${n1(y - 2.2)}h4.4v4.4h-4.4z" fill="${st.carta}" stroke="${st.luce}" stroke-width="1.2"/>`;
    if (rango === 1) return `<path d="${rombo(4)}" fill="${st.rosso}" stroke="${st.carta}" stroke-width=".8"/>`;
    return `<circle cx="${n1(x)}" cy="${n1(y)}" r="5.6" fill="${st.carta}" fill-opacity=".7" stroke="${st.rosso}" stroke-width="1.1"/><path d="M${n1(x)} ${n1(y - 7.6)}v3M${n1(x)} ${n1(y + 4.6)}v3M${n1(x - 7.6)} ${n1(y)}h3M${n1(x + 4.6)} ${n1(y)}h3" stroke="${st.rosso}" stroke-width="1.1"/><path d="${rombo(2.6)}" fill="${st.rosso}"/>`;
  }

  /** Quanta parte della mappa è terra, bosco o ghiaccio: i dati sullo schermo sono quelli veri. */
  function misure(t) {
    let tutto = 0, terra = 0, bosco = 0, gelo = 0;
    for (let i = 0; i < t.N; i++) {
      if (!t.dentro(t.px(i), t.py(i))) continue;
      tutto++;
      if (t.ghiacci[i] > 0) gelo++; else if (t.terra(i) && !t.lago[i]) { terra++; if (t.bosco[i]) bosco++; }
    }
    return {acqua: (tutto - terra - gelo) / tutto, gelo: gelo / tutto, bosco: bosco / tutto};
  }
  const percento = v => `${Math.round(v * 100)}%`;
  const scritta = (x, y, corpo, testo, altro = '') => `<text x="${x}" y="${y}" font-size="${corpo}" ${altro}>${testo}</text>`;

  function indicatore(x, y, valore, nome, colore, n1) {
    const r = 33, g = Math.PI * 2 * Math.max(.001, Math.min(.999, valore)), arco = `M${x} ${y - r}A${r} ${r} 0 ${valore > .5 ? 1 : 0} 1 ${n1(x + sin(g) * r)} ${n1(y - cos(g) * r)}`;
    let tacche = '';
    for (let k = 0; k < 36; k++) { const a = k * Math.PI / 18, b = k % 9 ? 42 : 45; tacche += `M${n1(x + sin(a) * 39)} ${n1(y - cos(a) * 39)}L${n1(x + sin(a) * b)} ${n1(y - cos(a) * b)}`; }
    return `<path d="${tacche}" stroke="${st.luce}" stroke-width=".8" stroke-opacity=".7"/><circle cx="${x}" cy="${y}" r="${r}" fill="${st.mare}" stroke="${st.luce}" stroke-opacity=".22" stroke-width="5"/><path d="${arco}" fill="none" stroke="${colore}" stroke-width="5"/>${scritta(x, y + 4, 17, percento(valore), 'text-anchor="middle"')}${scritta(x, y + 16, 8, nome, 'letter-spacing="1" text-anchor="middle"')}`;
  }

  /** `a` contiene gli attrezzi di disegno.js. */
  function scena(t, a) {
    const {n1, linea, chiusa, sagoma, corsi, confini, ovale, terra, titolo, larghezza} = a, {W, H, N, mondo, scala: sc} = t, defs = [], sotto = [], sopra = [];
    const curva = (valore, colore, spessore, opacita, riempi = 0) => { const d = sagoma(Float32Array.from({length: N}, (_, i) => valore(i)), 0); if (d) sotto.push(`<path d="${d}" fill="${riempi ? colore : 'none'}" fill-opacity="${riempi}" stroke="${colore}" stroke-width="${spessore}" stroke-opacity="${opacita}"/>`); };
    const dati = misure(t);
    defs.push(`<pattern id="boschi-futura" width="5" height="8" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="2" r=".95" fill="${st.bosco}"/><circle cx="3.7" cy="6" r=".95" fill="${st.bosco}"/></pattern>`,
      `<pattern id="paludi-futura" width="10" height="7" patternUnits="userSpaceOnUse"><path d="M0 1.5h6M5 5h5" stroke="${st.luce}" stroke-width=".8"/></pattern>`);

    /* ----- mare: curve di profondità ----- */
    sotto.push(`<rect width="${W}" height="${H}" fill="${st.mare}"/>`);
    for (const [d, o] of [[95, .2], [62, .25], [36, .32], [16, .42]]) curva(i => d * sc - t.daTerra[i], '#2b86ad', .7, o, .07);

    /* ----- griglia ----- */
    if (mondo) {
      let fine = '', forte = '';
      for (let lon = -165; lon <= 165; lon += 15) { const l = linea(Array.from({length: 37}, (_, i) => O.punto((i * 5 - 90) * RAD, lon * RAD))); if (lon % 45) fine += l; else forte += l; }
      for (let lat = -75; lat <= 75; lat += 15) { const p = O.punto(lat * RAD, -Math.PI), q = O.punto(lat * RAD, Math.PI), l = `M${n1(p[0])} ${n1(p[1])}H${n1(q[0])}`; if (lat) fine += l; else forte += l; }
      a.griglia = `<path d="${fine}" fill="none" stroke="${st.luce}" stroke-width=".5" stroke-opacity=".2"/><path d="${forte}" fill="none" stroke="${st.luce}" stroke-width=".8" stroke-opacity=".34"/>`;
    } else {
      let righe = '', croci = '';
      for (let x = 100; x < W; x += 100) righe += `M${x} 0V${H}`;
      for (let y = 105; y < H; y += 105) righe += `M0 ${y}H${W}`;
      for (let x = 100; x < W; x += 100) for (let y = 105; y < H; y += 105) croci += `M${x - 4} ${y}h8M${x} ${y - 4}v8`;
      a.griglia = `<path d="${righe}" stroke="${st.luce}" stroke-width=".5" stroke-opacity=".13"/><path d="${croci}" stroke="${st.luce}" stroke-width=".8" stroke-opacity=".55"/>`;
    }

    /* ----- terre, stati, quote ----- */
    sotto.push(`<path d="${terra}" fill="${st.terra}"/><g clip-path="url(#terra-futura)">`);
    for (const {d, tinta} of confini) sotto.push(`<path d="${d}" fill="${TINTE[tinta]}" fill-opacity=".09"/>`);
    for (const [q, o] of [[.12, .16], [.24, .2], [.36, .24], [.48, .28]]) curva(i => t.campo[i] - q, st.luce, .5, o, .025);
    const cresta = i => t.rilievo[i] > .02 ? t.rilievo[i] + .1 * t.rumore(t.px(i) / 16, t.py(i) / 16) : 0;
    for (const [q, o] of [[.14, .5], [.28, .6], [.42, .7], [.56, .8], [.7, .95]]) curva(i => cresta(i) - q, '#a9eefc', .6, o, .07);
    const selva = sagoma(Float32Array.from({length: N}, (_, i) => t.bosco[i] && !t.lago[i] ? .5 : -.5), 1), palude = sagoma(Float32Array.from({length: N}, (_, i) => t.palude[i] ? .5 : -.5), 1);
    sotto.push(`<path d="${selva}" fill="${st.bosco}" fill-opacity=".1" stroke="${st.bosco}" stroke-opacity=".5" stroke-width=".6"/><path d="${selva}" fill="url(#boschi-futura)" fill-opacity=".75"/><path d="${palude}" fill="url(#paludi-futura)" fill-opacity=".7"/>`);
    if (mondo) { const g = sagoma(t.ghiacci, 0); sotto.push(`<path d="${g}" fill="${st.gelo}" fill-opacity=".36" stroke="${st.gelo}" stroke-width=".8" stroke-opacity=".8"/>`); }
    sotto.push(`<path d="${corsi(3)}" fill="#37b6e0"/>`);
    for (const {d} of confini) sotto.push(`<path d="${d}" fill="none" stroke="${st.rosso}" stroke-width=".9" stroke-opacity=".6" stroke-dasharray="7 2.5 1.5 2.5"/>`);
    sotto.push('</g>');
    for (const l of t.laghi) { const d = a.lago(l); sotto.push(`<path d="${d}" fill="#0a3a55"/>${luminosa(d, st.luce, .9, .6)}`); }
    sotto.push(luminosa(terra, st.luce, mondo ? .9 : 1.2, sc), a.griglia);
    for (const l of t.strade) sotto.push(`<path d="${linea(l)}" fill="none" stroke="${st.strada}" stroke-width="4" stroke-opacity=".13"/><path d="${linea(l)}" fill="none" stroke="${st.strada}" stroke-width="1" stroke-opacity=".9"/>`);
    if (mondo) {
      // la traccia a terra di un'orbita inclinata
      const orbita = [-.4, 1.69].map(f => linea(Array.from({length: 121}, (_, i) => { const lon = (i * 3 - 180) * RAD; return O.punto(.9 * sin(lon + f), lon); })));
      sotto.push(`<path d="${orbita.join('')}" fill="none" stroke="${st.inchiostro}" stroke-width=".7" stroke-opacity=".45" stroke-dasharray="2 5"/>`);
    }

    /* ----- titolo e dati ----- */
    const k = t.cartiglio, cx = k.x + k.w / 2, attributi = `text-anchor="middle" fill="${st.rosso}" data-k="${a.chiaveTitolo}"`;
    if (mondo) {
      const c = Terreno.creaCaso(`${t.seme}/stelle`);
      let stelle = '';
      for (let n = 0; n < 230; n++) { const r = quad(c()) * 1 + .35, o = c.tra(.25, .9); stelle += `<circle cx="${n1(c.tra(10, W - 10))}" cy="${n1(c.tra(10, H - 10))}" r="${n1(r)}" fill-opacity="${n1(o)}"/>`; }
      a.cielo = `<g fill="${st.inchiostro}">${stelle}</g>${[[46, .035], [30, .05], [17, .08], [8, .14]].map(([g, o]) => `<path d="${ovale(g / 2)}" fill="none" stroke="${st.luce}" stroke-width="${g}" stroke-opacity="${o}"/>`).join('')}`;
      const bordo = (lato, lat, d) => { const g = lat / 90; return [O.cx + lato * (O.B + (O.B + d) * Math.sqrt(1 - g * g)), O.cy - (O.B + d) * g]; };
      let tacche = '', gradi = '';
      for (const lato of [-1, 1]) for (let lat = -85; lat <= 85; lat += 5) {
        const p = bordo(lato, lat, 5), q = bordo(lato, lat, !lat || lat % 30 ? 9 : 14);
        tacche += `M${n1(p[0])} ${n1(p[1])}L${n1(q[0])} ${n1(q[1])}`;
        if (lat % 30 === 0) { const s = bordo(lato, lat, lat ? 19 : 12); gradi += scritta(n1(s[0]), n1(s[1] + 3), 9, `${Math.abs(lat)}°${lat ? lat > 0 ? ' N' : ' S' : ''}`, `text-anchor="${lato < 0 ? 'end' : 'start'}"`); }
      }
      const corpo = Math.min(38, 38 * 400 / larghezza(titolo, 38, 10));
      sopra.push(`${luminosa(ovale(0), st.luce, 1.6)}<path d="${ovale(5)}" fill="none" stroke="${st.luce}" stroke-width=".6" stroke-opacity=".6"/><path d="${tacche}" stroke="${st.luce}" stroke-width=".8"/>${gradi}`,
        scritta(cx, 56, 11, `RILEVAMENTO ORBITALE · ${t.stati.length} STATI · ${t.citta.length} CITTÀ`, 'letter-spacing="2.5" text-anchor="middle"'), scritta(cx, 100, n1(corpo), a.titoloSicuro, `letter-spacing="10" ${attributi}`),
        `<path d="M${cx - 210} 118H${cx - 30}l8 6h44l8-6H${cx + 210}" fill="none" stroke="${st.luce}" stroke-width="1"/>`,
        indicatore(94, 92, dati.acqua, 'ACQUE', '#37b6e0', n1), indicatore(W - 94, 92, dati.bosco, 'BOSCHI', st.bosco, n1), indicatore(W - 94, 756, dati.gelo, 'GHIACCI', st.gelo, n1));
    } else {
      const x = k.x + 8, y = k.y + 8, w = k.w - 16, h = k.h - 16, l = 160;
      const corpo = Math.min(32, 31 * 215 / larghezza(titolo, 31, 5));
      sopra.push(`<path d="M${x + 12} ${y}H${x + w}V${y + h - 12}l-12 12H${x}V${y + 12}Z" fill="${st.carta}" fill-opacity=".92" stroke="${st.luce}" stroke-width="1"/><path d="M${x + 12} ${y}h60M${x + w - 12} ${y + h}h-60" stroke="${st.luce}" stroke-width="3"/>`,
        scritta(cx, y + 20, 9, `ACQUE ${percento(dati.acqua)} · BOSCHI ${percento(dati.bosco)} · ${t.citta.length} CITTÀ`, 'letter-spacing="1" text-anchor="middle"'), scritta(cx, y + 55, n1(corpo), a.titoloSicuro, `letter-spacing="5" ${attributi}`),
        `<path d="M${cx - l / 2} ${y + 68}v6h${l}v-6M${cx} ${y + 70}v4M${cx - l / 4} ${y + 72}v2M${cx + l / 4} ${y + 72}v2" fill="none" stroke="${st.luce}" stroke-width="1"/>`,
        [0, 1, 2].map(j => scritta(cx - l / 2 + j * l / 2, y + 86, 9, `${j * 250}${j === 2 ? ' km' : ''}`, 'text-anchor="middle"')).join(''));
    }

    /* ----- bussola e cornice ----- */
    const {x, y, r} = t.rosa;
    let gradi = '';
    for (let n = 0; n < 24; n++) { const g = n * Math.PI / 12, p = n % 6 ? .84 : .74; gradi += `M${n1(x + sin(g) * r * .94)} ${n1(y - cos(g) * r * .94)}L${n1(x + sin(g) * r * p)} ${n1(y - cos(g) * r * p)}`; }
    sopra.push(`<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r * .94)}" fill="${st.carta}" fill-opacity=".45" stroke="${st.luce}" stroke-width="1"/><path d="${gradi}" stroke="${st.luce}" stroke-width=".9"/><path d="M${n1(x)} ${n1(y - r * .66)}L${n1(x + r * .2)} ${n1(y + r * .3)}L${n1(x)} ${n1(y + r * .12)}L${n1(x - r * .2)} ${n1(y + r * .3)}Z" fill="${st.rosso}"/>${scritta(n1(x), n1(y - r - 3), n1(r * .24 + 5), 'N', 'text-anchor="middle"')}`);
    let coordinate = '';
    if (!mondo) {
      for (let n = 0; n < 12; n++) for (const v of [9.5, H - 3.5]) coordinate += scritta(n * 100 + 50, v, 8, String.fromCharCode(65 + n), 'text-anchor="middle"');
      for (let n = 0; n < 8; n++) for (const v of [6.5, W - 6.5]) coordinate += scritta(v, n1(n * 105 + 55), 8, n + 1, 'text-anchor="middle"');
    }
    const angolo = (u, v, a, b) => `M${u} ${v + 46 * b}V${v}H${u + 46 * a}`;
    const cornice = `<path d="M0 0H${W}V${H}H0ZM12 12V${H - 12}H${W - 12}V12Z" fill="${st.carta}"/><path d="M12 12H${W - 12}V${H - 12}H12Z" fill="none" stroke="${st.luce}" stroke-width=".8" stroke-opacity=".6"/><path d="${angolo(12, 12, 1, 1)}${angolo(W - 12, 12, -1, 1)}${angolo(12, H - 12, 1, -1)}${angolo(W - 12, H - 12, -1, -1)}" fill="none" stroke="${st.luce}" stroke-width="3"/>${coordinate}`;
    return {defs, sotto, sopra, cornice, cielo: a.cielo ?? ''};
  }

  return {STILE, scena, simbolo};
})();

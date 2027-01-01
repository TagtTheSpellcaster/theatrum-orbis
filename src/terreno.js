// Motore: geografia di una mappa a partire da un seme. Nessun accesso alla pagina: si prova anche con Node.
import {Calcolo} from './calcolo.js';

/** Versione della geografia: va aumentata quando lo stesso seme, con le stesse scelte, dà un'altra mappa. */
export const MOTORE = 1;

export const Terreno = (() => {
  const {sin, cos, exp, log, asin, acos, pow, hypot, quad} = Calcolo;
  const W = 1200, H = 840, P = 4, M = 4; // misure della mappa, lato di una cella, celle oltre il bordo
  const NX = W / P + 2 * M + 1, NY = H / P + 2 * M + 1, N = NX * NY;
  const px = i => (i % NX - M) * P, py = i => (Math.floor(i / NX) - M) * P;
  const cella = (x, y) => Math.max(0, Math.min(NX - 1, Math.round(x / P) + M)) + NX * Math.max(0, Math.min(NY - 1, Math.round(y / P) + M));
  const nelFoglio = (x, y, m = 0) => x >= m && y >= m && x <= W - m && y <= H - m;
  const VICINI = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];

  function creaCaso(testo) {
    let a = 2166136261;
    for (const c of testo) a = Math.imul(a ^ c.codePointAt(0), 16777619);
    const r = () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    r.tra = (min, max) => min + r() * (max - min);
    r.uno = lista => lista[Math.floor(r() * lista.length)];
    return r;
  }

  function creaRumore(caso) {
    const p = Array.from({length: 256}, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    const gx = new Float64Array(256), gy = new Float64Array(256);
    for (let i = 0; i < 256; i++) { const a = caso() * 2 * Math.PI; gx[i] = cos(a); gy[i] = sin(a); }
    const s = t => t * t * t * (t * (t * 6 - 15) + 10);
    const base = (x, y) => {
      const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y;
      const sinistra = p[X & 255] + Y, destra = p[X + 1 & 255] + Y, a = s(u), b = s(v);
      const n = p[sinistra & 255], m = p[destra & 255], k = p[sinistra + 1 & 255], l = p[destra + 1 & 255]; // i quattro angoli della maglia
      return (((gx[n] * u + gy[n] * v) * (1 - a) + (gx[m] * (u - 1) + gy[m] * v) * a) * (1 - b) + ((gx[k] * u + gy[k] * (v - 1)) * (1 - a) + (gx[l] * (u - 1) + gy[l] * (v - 1)) * a) * b) * 1.5;
    };
    return (x, y, ottave = 1) => {
      let t = 0, k = 1, somma = 0;
      for (let o = 0; o < ottave; o++) { t += k * base(x, y); somma += k; k *= .5; x = x * 2 + 17.3; y = y * 2 - 9.1; }
      return t / somma;
    };
  }

  /** Rumore nello spazio: sulla superficie di una sfera non ha giunture né poli. */
  function creaRumoreSfera(caso) {
    const p = Array.from({length: 256}, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    const gx = new Float64Array(256), gy = new Float64Array(256), gz = new Float64Array(256);
    for (let i = 0; i < 256; i++) { const z = caso.tra(-1, 1), a = caso() * 2 * Math.PI, q = Math.sqrt(1 - z * z); gx[i] = q * cos(a); gy[i] = q * sin(a); gz[i] = z; }
    const s = t => t * t * t * (t * (t * 6 - 15) + 10), tra = (a, b, t) => a + (b - a) * t;
    const base = (x, y, z) => {
      const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = x - X, v = y - Y, w = z - Z, a = s(u), b = s(v);
      const A = p[X & 255] + Y, B = p[X + 1 & 255] + Y, A0 = p[A & 255] + Z, A1 = p[A + 1 & 255] + Z, B0 = p[B & 255] + Z, B1 = p[B + 1 & 255] + Z;
      const d = (n, x, y, z) => gx[n] * x + gy[n] * y + gz[n] * z; // un angolo del cubo
      const piano = k => tra(tra(d(p[A0 + k & 255], u, v, w - k), d(p[B0 + k & 255], u - 1, v, w - k), a), tra(d(p[A1 + k & 255], u, v - 1, w - k), d(p[B1 + k & 255], u - 1, v - 1, w - k), a), b);
      return tra(piano(0), piano(1), s(w)) * 1.5;
    };
    return ([x, y, z], f, ottave) => {
      let t = 0, k = 1, somma = 0;
      for (let o = 0; o < ottave; o++) { t += k * base(x * f + o * 7.3, y * f - o * 3.1, z * f + o * 5.7); somma += k; k *= .5; f *= 2; }
      return t / somma;
    };
  }

  /* Ovale di Ortelio: paralleli dritti ed equidistanti, meridiani ad archi di cerchio; il contorno è
     un rettangolo chiuso da due semicerchi. Latitudini e longitudini in radianti, nord in alto. */
  const Ovale = (() => {
    const cx = W / 2, cy = 466, B = 280, q = Math.PI / 2, k = B / q;
    return {
      cx, cy, B,
      punto(lat, lon) {
        const a = Math.abs(lon), F = (q * q / a + a) / 2;
        const x = a < 1e-6 ? 0 : a < q ? a - F + Math.sqrt(Math.max(0, F * F - lat * lat)) : Math.sqrt(Math.max(0, q * q - lat * lat)) + a - q;
        return [cx + Math.sign(lon) * x * k, cy - lat * k];
      },
      /** Un punto fuori dall'ovale vale come quello del bordo più vicino. */
      geo(x, y) {
        let u = (x - cx) / k, v = (cy - y) / k;
        const perno = Math.max(-q, Math.min(q, u)), d = hypot(u - perno, v);
        if (d > q) { u = perno + (u - perno) * q / d; v *= q / d; }
        const a = Math.abs(u), c = Math.sqrt(Math.max(0, q * q - v * v)), m = a > 1e-6 ? (a * a + v * v - q * q) / (2 * a) : 0;
        const lon = a >= c ? a - c + q : a > 1e-6 ? q * q / (Math.sqrt(m * m + q * q) - m) : 0;
        return [v, Math.sign(u) * Math.min(Math.PI, lon)];
      },
      /** Distanza dal bordo: positiva dentro. */
      margine: (x, y) => B - hypot(Math.max(0, Math.abs(x - cx) - B), y - cy),
    };
  })();

  /** Terre e ghiacci di un mondo intero; il bordo dell'ovale è portato dove c'è più oceano. */
  function creaMondo(caso) {
    const rumore = creaRumoreSfera(caso), sfera = (lat, lon) => [cos(lat) * cos(lon), cos(lat) * sin(lon), sin(lat)];
    const quanti = 4 + Math.floor(caso() * 3), nuclei = [];
    for (let k = 0; k < 400 && nuclei.length < quanti; k++) {
      const c = sfera(asin(caso.tra(-.72, .85)), caso.tra(-Math.PI, Math.PI)), r = nuclei.length < 2 ? caso.tra(.62, .8) : caso.tra(.36, .58);
      if (nuclei.every(n => acos(n.c[0] * c[0] + n.c[1] * c[1] + n.c[2] * c[2]) > (n.r + r) * .92)) nuclei.push({c, r});
    }
    const terre = (lat, lon) => {
      const v = sfera(lat, lon), a = .3 * rumore(v, 2.1, 3), b = .3 * rumore([v[1] + 5, v[2], v[0]], 2.1, 3), w = [v[0] + a, v[1] + b, v[2] + a - b];
      let primo = -9, secondo = -9;
      for (const n of nuclei) {
        const s = 1 - acos(Math.max(-1, Math.min(1, n.c[0] * v[0] + n.c[1] * v[1] + n.c[2] * v[2]))) / n.r;
        if (s > primo) { secondo = primo; primo = s; } else secondo = Math.max(secondo, s);
      }
      // dove due nuclei si equivalgono resta un braccio di mare
      const stretto = .3 * exp(-quad((primo - secondo) / .22));
      return Math.max(-.42, Math.min(.4, primo * .62)) - stretto + .95 * rumore(w, 1.9, 5) - .02;
    };
    let giro = 0, minimo = Infinity;
    for (let k = 0; k < 72; k++) {
      let peso = 0;
      for (let lat = -1.15; lat < 1.35; lat += .07) for (const d of [-.12, -.05, 0, .05, .12]) if (terre(lat, k * Math.PI / 36 + d) > 0) peso += cos(lat);
      if (peso < minimo) { minimo = peso; giro = k * Math.PI / 36 - Math.PI; }
    }
    return {
      terre: (lat, lon) => terre(lat, lon + giro),
      ghiaccio: (lat, lon) => (Math.abs(lat) - (lat < 0 ? 1.28 : 1.41)) * 1.9 + .75 * rumore(sfera(lat, lon + giro), 4.2, 5),
    };
  }

  class Coda { // coda con priorità: esce prima il valore minore
    constructor() { this.v = []; this.k = []; }
    get vuota() { return !this.v.length; }
    metti(v, k) {
      let i = this.v.length;
      while (i) { const g = i - 1 >> 1; if (this.k[g] <= k) break; this.v[i] = this.v[g]; this.k[i] = this.k[g]; i = g; }
      this.v[i] = v; this.k[i] = k;
    }
    togli() {
      const primo = this.v[0], v = this.v.pop(), k = this.k.pop(), n = this.v.length;
      if (n) {
        let i = 0;
        for (;;) {
          let f = 2 * i + 1;
          if (f >= n) break;
          if (f + 1 < n && this.k[f + 1] < this.k[f]) f++;
          if (this.k[f] >= k) break;
          this.v[i] = this.v[f]; this.k[i] = this.k[f]; i = f;
        }
        this.v[i] = v; this.k[i] = k;
      }
      return primo;
    }
  }

  /** Un campo con il valore di ogni cella. */
  function riempi(valore, Tipo = Float32Array) {
    const c = new Tipo(N);
    for (let i = 0; i < N; i++) c[i] = valore(i);
    return c;
  }

  function perVicini(i, fn) {
    const x = i % NX, y = (i - x) / NX;
    for (let n = 0; n < 8; n++) {
      const X = x + VICINI[n][0], Y = y + VICINI[n][1];
      if (X >= 0 && Y >= 0 && X < NX && Y < NY) fn(Y * NX + X, n > 3 ? 1.4142 : 1); // gli ultimi quattro sono in diagonale
    }
  }

  /** Distanza euclidea, in unità della mappa, dalla cella più vicina che soddisfa `origine`. */
  function distanze(origine) {
    const INF = 1e9, d = new Float64Array(N);
    for (let i = 0; i < N; i++) d[i] = origine(i) ? 0 : INF;
    const riga = (inizio, passo, n) => {
      const f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
      for (let q = 0; q < n; q++) f[q] = d[inizio + q * passo];
      let k = 0;
      z[0] = -INF * 9; z[1] = INF * 9;
      for (let q = 1; q < n; q++) {
        let s;
        do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * (q - r)); } while (s <= z[k] && --k > -1);
        v[++k] = q; z[k] = s; z[k + 1] = INF * 9;
      }
      k = 0;
      for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[inizio + q * passo] = quad(q - v[k]) + f[v[k]]; }
    };
    for (let x = 0; x < NX; x++) riga(x, NX, NY);
    for (let y = 0; y < NY; y++) riga(y * NX, 1, NX);
    return riempi(i => Math.min(5000, Math.sqrt(d[i]) * P));
  }

  function componenti(vale) {
    const di = new Int32Array(N).fill(-1), gruppi = [];
    for (let i = 0; i < N; i++) {
      if (di[i] !== -1 || !vale(i)) continue;
      const g = [i];
      di[i] = gruppi.length;
      for (let q = 0; q < g.length; q++) perVicini(g[q], (j, l) => { if (l === 1 && di[j] === -1 && vale(j)) { di[j] = gruppi.length; g.push(j); } });
      gruppi.push(g);
    }
    return {di, gruppi};
  }

  /** Contorni chiusi del campo al livello 0; oltre il bordo il campo vale meno di zero. */
  function contorni(campo) {
    const nx = NX + 2, ny = NY + 2, v = (x, y) => x < 1 || y < 1 || x > NX || y > NY ? -.02 : campo[(y - 1) * NX + x - 1];
    const dopo = new Map(), punti = new Map(), emerso = new Uint8Array(nx * ny);
    for (let i = 0; i < N; i++) if (campo[i] > 0) emerso[(Math.floor(i / NX) + 1) * nx + i % NX + 1] = 1;
    const lato = (x1, y1, x2, y2) => {
      const k = x1 < x2 || y1 < y2 ? (y1 * nx + x1) * 2 + (x1 === x2 ? 1 : 0) : (y2 * nx + x2) * 2 + (x1 === x2 ? 1 : 0);
      if (!punti.has(k)) {
        const a = v(x1, y1), b = v(x2, y2), t = Math.max(.02, Math.min(.98, a / (a - b)));
        punti.set(k, [(x1 + (x2 - x1) * t - 1 - M) * P, (y1 + (y2 - y1) * t - 1 - M) * P]);
      }
      return k;
    };
    for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
      const c = y * nx + x, s = [emerso[c], emerso[c + 1], emerso[c + nx + 1], emerso[c + nx]], quanti = s[0] + s[1] + s[2] + s[3];
      if (!quanti || quanti === 4) continue; // quasi tutte le celle: qui il contorno non passa
      const q = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
      // ogni segmento va da un'uscita a un'entrata, girando in senso orario attorno alla parte positiva
      const esce = [], entra = [];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        if (s[i] !== s[j]) (s[i] ? esce : entra).push([i, lato(...q[i], ...q[j])]);
      }
      if (esce.length === 1) dopo.set(esce[0][1], entra[0][1]);
      else for (const [i, k] of esce) dopo.set(k, entra.find(e => e[0] === (i + 3) % 4)[1]);
    }
    const linee = [];
    for (const k0 of dopo.keys()) {
      const l = [];
      let k = k0;
      while (dopo.has(k)) { l.push(punti.get(k)); const s = dopo.get(k); dopo.delete(k); k = s; }
      if (l.length > 5) linee.push(l);
    }
    return linee;
  }

  const media = (l, volte) => {
    for (; volte; volte--) l = l.map((p, i) => i && i < l.length - 1 ? [(l[i - 1][0] + 2 * p[0] + l[i + 1][0]) / 4, (l[i - 1][1] + 2 * p[1] + l[i + 1][1]) / 4] : p);
    return l;
  };

  const FORME = {
    costa: 'Costa occidentale', orientale: 'Costa orientale', continente: 'Continente', interno: 'Mare interno', arcipelago: 'Arcipelago', planisfero: 'Planisfero',
  };

  const TIPI = ['continenti', 'stati', 'citta', 'mari', 'catene', 'boschi', 'laghi', 'fiumi', 'ignote'];

  // nomi inventati, sillaba per sillaba
  function creaNomi(caso) {
    const A = ['Bren', 'Cal', 'Dor', 'Ester', 'Fal', 'Gar', 'Hel', 'Ister', 'Kor', 'Lan', 'Mar', 'Nev', 'Ost', 'Per', 'Quer', 'Rov', 'Sel', 'Tar', 'Ul', 'Val', 'Ver', 'Zar', 'Ard', 'Bel', 'Cor', 'Ond', 'Sil', 'Tor'];
    const B = ['a', 'e', 'i', 'o', 'an', 'ar', 'en', 'er', 'ol', 'ist', 'av', 'ed'];
    const C = ['dor', 'na', 'mar', 'th', 'ra', 'len', 'via', 'gard', 'sa', 'ne', 'ria', 'mond', 'lia', 'stra', 'ta', 'van'];
    const usati = new Set();
    return () => {
      for (;;) {
        const n = caso.uno(A) + caso.uno(B) + caso.uno(C);
        if (n.length > 9 || /[^aeiou]{4}|(..).?\1/.test(n) || usati.has(n.slice(0, 4))) continue;
        usati.add(n.slice(0, 4));
        return n;
      }
    };
  }

  /* Parte di terre emerse con l'acqua a 0 e a 10: agli estremi ogni forma resta riconoscibile. Con l'acqua a 5 decide il seme. */
  const TERRE = {costa: [.94, .22], orientale: [.94, .22], continente: [.84, .16], interno: [.93, .24], arcipelago: [.62, .12], planisfero: [.72, .1]};
  /** Alza o abbassa le terre finché ne emerge la parte voluta. */
  function allaga(campo, acqua, [secco, sommerso], conta) {
    const valori = campo.filter((_, i) => conta(i)).sort(), ora = valori.reduce((s, v) => s + (v > 0), 0) / valori.length;
    const voluta = acqua < 5 ? ora + Math.max(0, secco - ora) * (5 - acqua) / 5 : ora - Math.max(0, ora - sommerso) * (acqua - 5) / 5;
    const livello = valori[Math.min(valori.length - 1, Math.floor(valori.length * (1 - voluta)))];
    for (let i = 0; i < campo.length; i++) campo[i] -= livello;
  }

  function crea({seme = 'orbis', forma = 'costa', montagne = 5, foreste = 5, acqua = 5} = {}) {
    const caso = parte => creaCaso(`${seme}/${forma}/${parte}`);
    const rumore = creaRumore(caso('rumore')), dettaglio = creaRumore(caso('dettaglio'));

    // terra e mare
    // il planisfero è a scala maggiore: figure più piccole, niente strade, villaggi, paludi e colline
    const mondo = forma === 'planisfero', scala = mondo ? .6 : 1, globo = mondo && creaMondo(caso('mondo'));
    const dentro = mondo ? (x, y, m = 0) => Ovale.margine(x, y) >= m : nelFoglio;
    const ghiacci = new Float32Array(N).fill(-1), gelo = i => ghiacci[i] > 0, latitudine = i => Ovale.geo(px(i), py(i))[0] * 180 / Math.PI;
    const costiera = forma === 'costa' || forma === 'orientale';
    const c0 = caso('forma'), baia = [c0.tra(.45, .75), c0.tra(.9, 1.05)], campo = new Float32Array(N);
    if (mondo) for (let i = 0; i < N; i++) {
      const x = px(i), y = py(i), g = Ovale.geo(x, y);
      if (Ovale.margine(x, y) < -30) { campo[i] = -.02; continue; } // oltre il bordo le terre proseguono un poco, nascoste
      ghiacci[i] = globo.ghiaccio(...g);
      campo[i] = globo.terre(...g) + .05 * dettaglio(x / 20, y / 20, 2);
    } else for (let i = 0; i < N; i++) {
      const u = px(i) / W, v = py(i) / H, X = px(i) / H, Y = v;
      const raggio = hypot(2 * u - 1, 2 * v - 1), e = forma === 'orientale' ? 1 - u : u; // e: distanza dal lato del mare
      const s = costiera ? Math.min(.6, (e - .3) * 2) - .75 * exp(-quad((e - baia[0]) / .16) - quad((v - baia[1]) / .24))
        : forma === 'continente' ? .58 - raggio * .88
          : forma === 'interno' ? Math.min(.5, hypot((2 * u - 1) * 1.1, 2 * v - 1) * 1.1 - .62)
            : .02 - Math.max(0, raggio - .7) * .9;
      const f = forma === 'arcipelago' ? 3.4 : 2.1;
      const dx = rumore(X * 2.5 + 40, Y * 2.5, 3) * .22, dy = rumore(X * 2.5, Y * 2.5 + 70, 3) * .22;
      campo[i] = s + .8 * rumore((X + dx) * f, (Y + dy) * f, 5) + .07 * dettaglio(X * 26, Y * 26, 2);
    }
    if (acqua !== 5) allaga(campo, acqua, TERRE[forma], i => dentro(px(i), py(i)));
    if (mondo) for (let i = 0; i < N; i++) if (Ovale.margine(px(i), py(i)) >= -30) campo[i] = Math.max(ghiacci[i], campo[i]);
    const nelBordo = g => g.some(i => !dentro(px(i), py(i)));
    for (const g of componenti(i => campo[i] > 0).gruppi) if (g.length < 14) for (const i of g) campo[i] = -.02;
    for (const g of componenti(i => campo[i] <= 0).gruppi) if (g.length < (mondo ? 160 : 500) && !(g.length > 120 && nelBordo(g))) for (const i of g) campo[i] = .02;
    // niente buchi nelle calotte né ghiacci minuscoli
    if (mondo) for (const [vale, v] of [[i => !gelo(i), .02], [gelo, -.02]]) for (const g of componenti(vale).gruppi) if (g.length < 120) for (const i of g) ghiacci[i] = v;
    const terra = i => campo[i] > 0;
    if (mondo) for (let i = 0; i < N; i++) if (gelo(i) && !terra(i)) campo[i] = .02;
    const daMare = distanze(i => !terra(i)), daTerra = distanze(terra);
    const masse = componenti(terra);

    // catene montuose: linee di cresta, non macchie
    const cm = caso('monti'), catene = [], creste = [], rilievo = new Float32Array(N);
    const lontano = (x, y, senza) => { let d = 999; for (const p of creste) if (p.catena !== senza) d = Math.min(d, hypot(p.x - x, p.y - y)); return d; };
    const prevale = cm.tra(-.5, .5) + (costiera ? Math.PI / 2 : 0);
    for (let n = 0; n < (mondo ? montagne * 2 : montagne); n++) {
      let meglio = null;
      for (let k = 0; k < (mondo ? 220 : 60); k++) {
        const x = cm.tra(40, W - 40), y = cm.tra(40, H - 40), d = daMare[cella(x, y)];
        if (d < (mondo ? 18 : 40) || mondo && (!dentro(x, y, 16) || gelo(cella(x, y)))) continue;
        const voto = Math.min(d, 150) * .7 + Math.min(lontano(x, y), 260);
        if (!meglio || voto > meglio.voto) meglio = {x, y, voto};
      }
      if (!meglio) break;
      const lunga = (n ? cm.tra(130, 300) : cm.tra(380, 540)) * (forma === 'arcipelago' || mondo ? .5 : 1), forza = n ? cm.tra(.6, .95) : 1;
      const angolo = n % 2 ? prevale + cm.tra(.9, 2.2) : prevale + cm.tra(-.35, .35);
      const cammina = (x, y, a, lunghezza, catena) => {
        const l = [];
        for (let s = 0; s < lunghezza; s += 5) {
          a += rumore(x / 70 + n * 9, y / 70) * .16 + cm.tra(-.05, .05);
          x += cos(a) * 5; y += sin(a) * 5;
          if (!dentro(x, y, -12) || daMare[cella(x, y)] < 16 * scala || lontano(x, y, catena) < 50 * scala || gelo(cella(x, y))) break;
          l.push({x, y, a, catena});
        }
        return l;
      };
      const linea = [...cammina(meglio.x, meglio.y, angolo + Math.PI, lunga / 2, n).reverse(), ...cammina(meglio.x, meglio.y, angolo, lunga / 2, n)];
      if (linea.length < 12) continue;
      linea.forEach((p, i) => { p.f = forza * (.5 + .5 * pow(sin(Math.PI * (i + 1) / (linea.length + 1)), .6)) * (.88 + .3 * rumore(i / 5, n * 7)); });
      const rami = [];
      if (linea.length > 40) for (const lato of cm() < .5 ? [1] : [1, -1]) {
        const p = linea[Math.floor(linea.length * cm.tra(.25, .75))];
        const ramo = cammina(p.x, p.y, p.a + lato * cm.tra(.8, 1.3), cm.tra(50, 110) * scala, n);
        ramo.forEach((q, i) => { q.f = p.f * (.8 - .45 * i / ramo.length); });
        rami.push(ramo);
      }
      creste.push(...linea, ...rami.flat());
      catene.push({linea, rami, lunghezza: linea.length * 5});
    }
    for (const p of creste) {
      const r = 29 * scala * p.f, R = Math.ceil(r * 2.4 / P), c = cella(p.x, p.y);
      for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) {
        const X = c % NX + a, Y = Math.floor(c / NX) + b;
        if (X < 0 || Y < 0 || X >= NX || Y >= NY) continue;
        const i = Y * NX + X, d = hypot(px(i) - p.x, py(i) - p.y);
        rilievo[i] = Math.max(rilievo[i], p.f * exp(-quad(d / r)));
      }
    }

    // acque: ogni cella di terra scende fino al mare
    const quota = new Float64Array(N);
    for (let i = 0; i < N; i++) quota[i] = terra(i) ? Math.min(daMare[i], 300) / 300 * .5 + rilievo[i] + .22 * dettaglio(px(i) / 60, py(i) / 60, 3) + .3 : -1;
    const verso = new Int32Array(N).fill(-1), ordine = [], coda = new Coda(), visto = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (!terra(i)) { visto[i] = 1; if (daTerra[i] <= P * 1.5) coda.metti(i, -1); }
    while (!coda.vuota) {
      const i = coda.togli();
      if (terra(i)) ordine.push(i);
      perVicini(i, (j, l) => {
        if (visto[j]) return;
        visto[j] = 1; verso[j] = i;
        quota[j] = Math.max(quota[j], quota[i] + 1e-5 * l);
        coda.metti(j, quota[j]);
      });
    }
    const portata = new Float32Array(N);
    for (let k = ordine.length - 1; k >= 0; k--) { const i = ordine[k]; portata[i] += 1 + rilievo[i] * 5; if (terra(verso[i])) portata[verso[i]] += portata[i]; }
    const affluenti = new Map();
    for (const i of ordine) if (terra(verso[i])) affluenti.has(verso[i]) ? affluenti.get(verso[i]).push(i) : affluenti.set(verso[i], [i]);
    const posto = new Map(), fiumi = [], fiume = new Uint8Array(N);
    const sposta = i => [px(i) + 7 * dettaglio(px(i) / 34, py(i) / 34 + 50), py(i) + 7 * dettaglio(px(i) / 34 + 90, py(i) / 34)];
    const SOGLIA = mondo ? 260 : 420, foci = ordine.filter(i => !terra(verso[i]) && !gelo(i) && portata[i] > SOGLIA).sort((a, b) => portata[b] - portata[a]).slice(0, 16).map(i => [verso[i], i]);
    while (foci.length) {
      const [valle, foce] = foci.shift(), celle = [valle, foce], rami = [];
      for (let i = foce; ;) {
        const su = (affluenti.get(i) ?? []).sort((a, b) => portata[b] - portata[a]);
        for (const r of su.slice(1)) if (portata[r] > SOGLIA * .75) rami.push([i, r]);
        if (!su.length || portata[su[0]] < 70 || gelo(su[0])) break;
        celle.push(i = su[0]);
      }
      if (celle.length < 14) continue;
      let l = celle.map(sposta);
      if (posto.has(valle)) l[0] = posto.get(valle);
      l = media(l, 4);
      celle.forEach((i, k) => { if (k) { posto.set(i, l[k]); fiume[i] = 1; } });
      fiumi.push({punti: l.map((p, k) => [...p, portata[celle[Math.max(1, k)]]]), celle, affluente: terra(valle)});
      foci.push(...rami);
    }

    // laghi lungo i fiumi
    const cl = caso('laghi'), laghi = [], lago = new Uint8Array(N);
    const possibili = fiumi.flatMap(f => f.celle.slice(8, -3)).filter(i => daMare[i] > 55 && rilievo[i] < .3 && dentro(px(i), py(i), 50));
    for (let k = 0; k < 40 && possibili.length && laghi.length < (mondo ? 0 : 3); k++) {
      const [x, y] = posto.get(cl.uno(possibili)), r = cl.tra(13, 30), giro = cl.tra(0, 3), largo = cl.tra(.5, .8);
      if (laghi.some(l => hypot(l.x - x, l.y - y) < 190)) continue;
      const punti = Array.from({length: 40}, (_, j) => {
        const a = j / 40 * 2 * Math.PI, q = r * (1 + .4 * rumore(cos(a) * 1.3 + k * 5, sin(a) * 1.3, 2)), X = cos(a) * q, Y = sin(a) * q * largo;
        return [x + X * cos(giro) - Y * sin(giro), y + X * sin(giro) + Y * cos(giro)];
      });
      laghi.push({x, y, r, punti});
      for (let i = 0; i < N; i++) if (hypot(px(i) - x, py(i) - y) < r + 3) lago[i] = 1;
    }

    // paludi alle foci, boschi, colline
    const cb = caso('boschi'), paludi = [], palude = new Uint8Array(N);
    for (const f of fiumi.filter(f => !f.affluente)) {
      const i = f.celle[Math.min(f.celle.length - 1, 9)];
      if (!mondo && paludi.length < 2 && rilievo[i] < .05 && dentro(px(i), py(i), 50) && cb() < .5) {
        paludi.push({x: px(i), y: py(i)});
        for (let j = 0; j < N; j++) if (terra(j) && hypot((px(j) - px(i)) / 1.5, py(j) - py(i)) < 24 + 14 * dettaglio(px(j) / 20, py(j) / 20)) palude[j] = 1;
      }
    }
    const adatto = i => terra(i) && !gelo(i) && daMare[i] > 9 && rilievo[i] < .2 && !lago[i] && !palude[i];
    const verde = i => rumore(px(i) / 190 + 30, py(i) / 190 + 30, 3) + .12 * dettaglio(px(i) / 22, py(i) / 22)
      - (mondo ? .45 * exp(-quad((Math.abs(latitudine(i)) - 24) / 9)) + (Math.abs(latitudine(i)) > 66 ? .4 : 0) : 0); // rado presso i tropici e i poli
    const verdi = riempi(i => adatto(i) ? verde(i) : -Infinity, Float64Array), valori = verdi.filter(v => v > -Infinity).sort().reverse();
    const limite = foreste ? valori[Math.floor(valori.length * foreste * .034)] : Infinity;
    const selve = componenti(i => verdi[i] > limite).gruppi.filter(g => g.length > 45).sort((a, b) => b.length - a.length);
    const bosco = new Uint8Array(N);
    for (const g of selve) for (const i of g) bosco[i] = 1;
    const colle = i => !mondo && terra(i) && !bosco[i] && !lago[i] && !palude[i] && !fiume[i] && daMare[i] > 12 && (rilievo[i] > .07 && rilievo[i] < .3 || rumore(px(i) / 110 + 80, py(i) / 110, 2) > .42);

    // riquadro del titolo nell'angolo con meno terra, rosa dei venti nel mare più aperto
    const angoli = [[30, 30], [W - 330, 30], [30, H - 150], [W - 330, H - 150]].map(([x, y]) => {
      let peso = 0;
      for (let b = 0; b < 120; b += 8) for (let a = 0; a < 300; a += 8) { const i = cella(x + a, y + b); peso += terra(i) ? 1 + rilievo[i] * 4 : 0; }
      return {x, y, w: 300, h: 120, peso};
    }).sort((a, b) => a.peso - b.peso);
    const cartiglio = mondo ? {x: 300, y: 28, w: 600, h: 120} : angoli[0];
    const nelTitolo = (x, y, m = 0) => x > cartiglio.x - m && y > cartiglio.y - m && x < cartiglio.x + cartiglio.w + m && y < cartiglio.y + cartiglio.h + m;
    let rosa = {voto: -1};
    if (mondo) rosa = {x: 94, y: 756, r: 44};
    else for (let y = 90; y <= H - 90; y += 12) for (let x = 90; x <= W - 90; x += 12) {
      const voto = Math.min(daTerra[cella(x, y)], 90) - hypot(x - W / 2, y - H / 2) * .01;
      if (!nelTitolo(x, y, 75) && voto > rosa.voto) rosa = {x, y, voto};
    }
    if (!mondo) rosa.r = Math.max(26, Math.min(58, daTerra[cella(rosa.x, rosa.y)] * .75));

    // centri abitati: foci, fiumi e coste riparate
    const cc = caso('citta'), voti = [];
    for (let i = 0; i < N; i++) {
      const x = px(i), y = py(i);
      if (!terra(i) || rilievo[i] > .22 || lago[i] || palude[i] || !dentro(x, y, 34 * scala) || gelo(i) || nelTitolo(x, y, 24) || daMare[i] < 5) continue;
      voti.push([i, (fiume[i] ? 1 + log(portata[i] / 300) * .3 : 0) + (daMare[i] < 12 ? .8 : 0) - (bosco[i] ? .7 : 0) - (mondo && Math.abs(latitudine(i)) > 62 ? 1 : 0) + cc() * .9]);
    }
    voti.sort((a, b) => b[1] - a[1]);
    const citta = [];
    const centro = (i, rango) => { const [x, y] = posto.get(i) ?? [px(i), py(i)]; return {i, x, y, rango, massa: masse.di[i]}; };
    // nel planisfero ogni grande terra ha almeno una capitale
    const continenti = mondo ? masse.gruppi.map((g, n) => ({n, celle: g.filter(i => !gelo(i) && dentro(px(i), py(i)))})).filter(c => c.celle.length > 700).sort((a, b) => b.celle.length - a.celle.length).slice(0, 7) : [];
    for (const c of continenti) { const v = voti.find(([i]) => masse.di[i] === c.n); if (v) citta.push(centro(v[0], 0)); }
    for (const [quante, spazio, rango] of mondo ? [[10, 105, 0], [18, 62, 1]] : [[5, 235, 0], [13, 105, 1], [22, 72, 2]]) for (const [i] of voti) {
      if (citta.length >= quante) break;
      const nuova = centro(i, rango);
      if (citta.every(c => hypot(c.x - nuova.x, c.y - nuova.y) > spazio)) citta.push(nuova);
    }

    // territori: crescono dalle capitali, frenati da monti e fiumi
    const capitali = citta.filter(c => !c.rango), stato = new Int32Array(N).fill(-1), costo = new Float64Array(N).fill(Infinity), q = new Coda();
    const ostacolo = riempi(j => terra(j) ? 1 + rilievo[j] * 14 + (fiume[j] && portata[j] > 900 ? 5 : 0) + .6 * dettaglio(px(j) / 50, py(j) / 50, 2) : mondo ? 7 : 2.5, Float64Array);
    capitali.forEach((c, s) => { costo[c.i] = 0; stato[c.i] = s; q.metti(c.i, 0); });
    while (!q.vuota) {
      const i = q.togli();
      if (visto[i] === 2) continue;
      visto[i] = 2;
      perVicini(i, (j, l) => {
        const k = costo[i] + l * ostacolo[j];
        if (k < costo[j]) { costo[j] = k; stato[j] = stato[i]; q.metti(j, k); }
      });
    }

    for (let i = 0; i < N; i++) if (gelo(i)) stato[i] = -1;

    // strade: collegano i centri della stessa terra, aggirando i monti
    const fatica = new Float64Array(N); // costo di passare da una cella, calcolato la prima volta che serve: vale sempre più di 0
    const tracciaStrade = citta => {
      const strade = [], via = new Map(), lega = citta.map((_, i) => i), capo = i => lega[i] === i ? i : capo(lega[i]);
      const coppie = [];
      const spostate = new Map(citta.filter(c => c.spostata).map(c => [c.i, [c.x, c.y]]));
      if (!mondo) citta.forEach((a, i) => citta.slice(0, i).forEach((b, j) => { const d = hypot(a.x - b.x, a.y - b.y); if (a.massa === b.massa && a.massa >= 0 && d < 330 && a.rango + b.rango < 4) coppie.push([d, i, j]); }));
      for (const [, a, b] of coppie.sort((x, y) => x[0] - y[0])) {
        if (capo(a) === capo(b)) continue;
        const meta = citta[b], k = new Map([[citta[a].i, 0]]), da = new Map(), r = new Coda(), chiuse = new Set();
        r.metti(citta[a].i, 0);
        while (!r.vuota) {
          const i = r.togli();
          if (i === meta.i) break;
          if (chiuse.has(i)) continue;
          chiuse.add(i);
          perVicini(i, (j, l) => {
            if (!terra(j) || lago[j] || daMare[j] < 5 && j !== meta.i) return;
            const c = k.get(i) + l * (via.has(j) ? .45 : fatica[j] ||= 1 + rilievo[j] * 22 + (fiume[j] ? 2.5 : 0) + (bosco[j] ? .6 : 0) + (palude[j] ? .8 : 0) + .5 * Math.abs(dettaglio(px(j) / 40, py(j) / 40)));
            if (c < (k.get(j) ?? Infinity)) { k.set(j, c); da.set(j, i); r.metti(j, c + .45 * hypot(px(j) - meta.x, py(j) - meta.y) / P); }
          });
        }
        if (!da.has(meta.i)) continue;
        lega[capo(a)] = capo(b);
        const celle = [meta.i];
        while (da.has(celle.at(-1))) celle.push(da.get(celle.at(-1)));
        let tratto = [];
        const chiudi = () => {
          if (tratto.length > 2) {
            const l = media(tratto.map((i, n) => via.get(i) ?? (n === 0 || n === tratto.length - 1 ? spostate.get(i) ?? posto.get(i) : null) ?? sposta(i)), 5);
            tratto.forEach((i, n) => { if (!via.has(i)) via.set(i, l[n]); });
            strade.push(l);
          }
          tratto = [];
        };
        for (const i of celle) { tratto.push(i); if (via.has(i)) { chiudi(); tratto = [i]; } }
        chiudi();
      }
      return strade;
    };
    const strade = tracciaStrade(citta);

    // nomi
    const nome = creaNomi(caso('nomi')), cn = caso('titoli');
    const titolo = nome();
    for (const c of citta) c.nome = nome();
    const stati = capitali.map(c => ({nome: nome(), capitale: c}));
    for (const c of continenti) c.nome = nome();
    if (!mondo) for (const c of catene) c.nome = `${cn.uno(['Monti', 'Monti', 'Picchi', 'Creste'])} di ${nome()}`;
    const boschi = selve.slice(0, mondo ? 0 : 5).filter(g => g.length > 130).map(g => ({celle: g, nome: `${cn.uno(['Selva', 'Bosco', 'Foresta'])} di ${nome()}`}));
    for (const l of laghi) l.nome = `Lago ${nome()}`;
    if (!mondo) for (const f of fiumi.filter(f => !f.affluente).sort((a, b) => b.celle.length - a.celle.length).slice(0, 6)) if (f.celle.length > 35) f.nome = nome();
    const mari = mondo ? [1, 2, 3, 4].map(n => `${n < 4 ? 'Oceano' : 'Mare'} di ${nome()}`) : [`Mare di ${nome()}`, `Golfo di ${nome()}`];
    const gruppi = {continenti, stati, citta, mari: mari.map(nome => ({nome})), catene, boschi, laghi, fiumi, ignote: mondo ? [{nome: 'Terre incognite'}] : []};
    // la chiave riconosce un elemento anche dopo che ha cambiato nome o posto
    for (const [tipo, l] of Object.entries(gruppi)) for (const e of l) if (e.nome) Object.assign(e, {tipo, originale: e.nome, chiave: `${tipo}/${e.nome}`});

    return {W, H, P, NX, NY, N, px, py, cella, dentro, seme, forma, titolo, campo, terra, daMare, daTerra, rilievo, fiume, portata, lago, palude, bosco, colle, stato,
      ...gruppi, creste, paludi, strade, tracciaStrade, massa: i => masse.di[i], titoloOriginale: titolo, mondo, scala, ghiacci, cartiglio, rosa, nelTitolo, rumore, dettaglio, contorni};
  }

  /** Un nome inventato che non somiglia a quelli già presenti. */
  function inventaNome(presenti, seme) {
    const nome = creaNomi(creaCaso(`${seme}/nome`)), inizi = new Set(presenti.map(n => n.slice(0, 4)));
    for (let k = 0; k < 200; k++) { const n = nome(); if (!inizi.has(n.slice(0, 4))) return n; }
    return nome();
  }

  /** Le città aggiunte a mano hanno una chiave che nessun nome inventato può avere. */
  const AGGIUNTA = 'citta/#';

  /** Una copia della geografia con nomi e città cambiati a mano; `origine` resta quella del seme, `tolte` sono le città eliminate. */
  function applica(t, modifiche = {}) {
    if (!Object.keys(modifiche).length) return t;
    const di = chiave => chiave && Object.hasOwn(modifiche, chiave) ? modifiche[chiave] : null;
    const copia = e => { const m = di(e.chiave); return m ? {...e, nome: m.nome ?? e.nome, modifica: m} : e; };
    const nuovo = {...t, origine: t, titolo: di(`titolo/${t.titolo}`)?.nome ?? t.titolo};
    for (const tipo of TIPI) nuovo[tipo] = t[tipo].map(copia);
    for (const [chiave, m] of Object.entries(modifiche)) if (chiave.startsWith(AGGIUNTA) && m.punto)
      nuovo.citta.push({tipo: 'citta', chiave, nome: m.nome ?? '', originale: m.nome ?? '', rango: 1, modifica: m, aggiunta: true});
    nuovo.tolte = nuovo.citta.filter(c => c.modifica?.tolta);
    nuovo.citta = nuovo.citta.filter(c => !c.modifica?.tolta);
    for (const c of nuovo.citta) {
      const {punto, rango} = c.modifica ?? {};
      if (punto) { [c.x, c.y] = punto; c.i = t.cella(c.x, c.y); c.massa = t.massa(c.i); }
      const r = Math.min(rango ?? c.rango, t.mondo ? 1 : 2);
      c.spostata = Boolean(punto) || r !== c.rango; // il suo nome cerca un posto nuovo
      c.rango = r;
    }
    if (nuovo.tolte.length || nuovo.citta.some(c => c.spostata)) nuovo.strade = t.tracciaStrade(nuovo.citta);
    return nuovo;
  }

  return {crea, applica, inventaNome, AGGIUNTA, TIPI, creaCaso, contorni, riempi, Ovale, FORME, media};
})();

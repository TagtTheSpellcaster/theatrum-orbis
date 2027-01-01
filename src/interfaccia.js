// Interfaccia: l'unico modulo che usa la pagina.
import {VERSIONE, T} from './testi.js';
import {Terreno} from './terreno.js';
import {Disegno} from './disegno.js';
import {nuovaMappa, conScelte, leggiMappa, scriviMappa, nomeFile, semeACaso, Storia, SEME_MASSIMO} from './dati.js';
import {adatta, limita, ingrandisci, sposta} from './vista.js';

/** Crea un elemento; i figli di testo restano testo. */
function h(nome, attributi = {}, ...figli) {
  const e = document.createElement(nome);
  for (const [k, v] of Object.entries(attributi)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...figli.flat().filter(f => f != null && f !== false));
  return e;
}
const bottone = (testo, onclick, attributi = {}) => h('button', {type: 'button', onclick, ...attributi}, testo);

const preferenza = {
  leggi(k) { try { return localStorage.getItem(`theatrum-${k}`); } catch { return null; } },
  scrivi(k, v) { try { localStorage.setItem(`theatrum-${k}`, v); } catch { /* la mappa si può sempre salvare su file */ } },
};

function avverti(titolo, ...testi) {
  const d = h('dialog', {'aria-labelledby': 'titolo-avviso', onclose: () => d.remove()},
    h('h2', {id: 'titolo-avviso'}, titolo), testi.map(t => h('p', {}, t)), h('form', {method: 'dialog'}, h('button', {class: 'pri'}, T.chiudi)));
  document.body.append(d);
  d.showModal();
}

/* ---------- stato ---------- */

function ultimaMappa() {
  try { return leggiMappa(preferenza.leggi('mappa') ?? '').mappa; } catch { return nuovaMappa(); }
}
const storia = new Storia(ultimaMappa());
let terreno = null, chiaveTerreno = '', disegno = null; // ciò che si vede ora
let suFile = null;                                     // {nome, testo, scaricata}: l'ultimo file aperto o salvato

/* ---------- comandi ---------- */

const cambia = scelte => { if (storia.cambia(conScelte(storia.attuale, scelte))) aggiorna(); };
const forma = h('select', {onchange: () => cambia({forma: forma.value})}, Object.entries(Terreno.FORME).map(([k, n]) => h('option', {value: k}, n)));
const stili = Object.entries(T.stili).map(([k, n]) => {
  const scelta = h('input', {type: 'radio', name: 'stile', value: k, onchange: () => cambia({stile: k})});
  return {scelta, riga: h('label', {class: 'spunta'}, scelta, n)};
});
const seme = h('input', {maxlength: SEME_MASSIMO, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'aiuto-seme',
  onchange: () => cambia({seme: seme.value}), onkeydown: e => { if (e.key === 'Enter') cambia({seme: seme.value}); }});
const cursore = campo => {
  const valore = h('output', {}), barra = h('input', {type: 'range', min: 0, max: 10, oninput: () => { valore.textContent = barra.value; }, onchange: () => cambia({[campo]: +barra.value})});
  return {mostra: v => { barra.value = v; valore.textContent = v; }, riga: h('label', {}, h('span', {class: 'riga'}, T[campo], valore), barra)};
};
const montagne = cursore('montagne'), foreste = cursore('foreste');
const nomi = h('input', {type: 'checkbox', onchange: () => cambia({nomi: nomi.checked})});
const senzaPosto = h('div', {hidden: true});
const bottoneAnnulla = bottone(T.annulla, () => { storia.annulla(); aggiorna(); });
const bottoneRipeti = bottone(T.ripeti, () => { storia.ripeti(); aggiorna(); });
const bottoneTema = bottone('', cambiaTema);
const esporta = [bottone(T.svg, esportaSVG), bottone(T.png, esportaPNG)];
const salvato = h('span', {id: 'salvato', class: 'mut'});
const annunci = h('p', {role: 'status', class: 'nascosto'});

const foglio = h('div', {id: 'foglio'});
const attesa = h('p', {id: 'attesa', hidden: true}, T.disegno);
const riquadro = h('div', {id: 'riquadro', tabindex: '0', role: 'group', 'aria-label': T.mappa}, foglio, attesa);

function componiPagina() {
  document.body.append(
    h('a', {class: 'salta', href: '#riquadro', onclick: e => { e.preventDefault(); riquadro.focus(); }}, T.saltaAllaMappa),
    h('header', {}, h('h1', {}, T.app), bottoneAnnulla, bottoneRipeti, bottone(T.apri, scegliFile), bottone(T.salva, salvaFile), esporta, bottoneTema, salvato),
    h('main', {},
      h('section', {id: 'comandi', class: 'card', 'aria-label': T.comandi},
        h('fieldset', {}, h('legend', {}, T.stile), stili.map(s => s.riga)),
        h('label', {}, T.forma, forma), h('label', {}, T.seme, seme), h('p', {id: 'aiuto-seme', class: 'mut'}, T.semeAiuto),
        bottone(T.nuova, () => cambia({seme: semeACaso()}), {class: 'pri'}),
        montagne.riga, foreste.riga, h('label', {class: 'spunta'}, nomi, T.nomi), senzaPosto),
      h('section', {id: 'tavola'}, riquadro, h('div', {id: 'zoom'},
        bottone('+', () => zoomAlCentro(1.5), {'aria-label': T.ingrandisci, title: T.ingrandisci}),
        bottone('−', () => zoomAlCentro(1 / 1.5), {'aria-label': T.rimpicciolisci, title: T.rimpicciolisci}),
        bottone(T.intera, () => mostraVista(adatta(misure())))))),
    h('footer', {}, h('span', {}, T.copyright), h('span', {}, T.versione(VERSIONE))), annunci);
}

/* ---------- tema ---------- */

const scuro = matchMedia('(prefers-color-scheme: dark)');
const temaScelto = () => ['chiaro', 'scuro'].includes(preferenza.leggi('tema')) ? preferenza.leggi('tema') : 'auto';
function applicaTema() {
  const t = temaScelto();
  document.documentElement.dataset.tema = t === 'auto' ? (scuro.matches ? 'scuro' : 'chiaro') : t;
  bottoneTema.textContent = T.tema[t];
}
function cambiaTema() {
  preferenza.scrivi('tema', {auto: 'chiaro', chiaro: 'scuro', scuro: 'auto'}[temaScelto()]);
  applicaTema();
}

/* ---------- disegno ---------- */

const fogliStile = {};
/** La pagina vieta gli stili in linea: quello del disegno si applica come foglio a parte, uno per stile. */
function mostraDisegno(svg, stile) {
  const [blocco, regole] = svg.match(/<style>([^<]*)<\/style>/), e = new DOMParser().parseFromString(svg.replace(blocco, ''), 'image/svg+xml').documentElement;
  if (e.localName !== 'svg') throw new Error('SVG non valido');
  if (!fogliStile[stile]) {
    fogliStile[stile] = new CSSStyleSheet();
    fogliStile[stile].replaceSync(regole);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, fogliStile[stile]];
  }
  e.setAttribute('width', terreno.W);
  e.setAttribute('height', terreno.H);
  foglio.replaceChildren(document.importNode(e, true));
}

let turno = 0;
async function aggiorna() {
  const mappa = storia.attuale, mio = ++turno;
  preferenza.scrivi('mappa', scriviMappa(mappa));
  forma.value = mappa.forma; seme.value = mappa.seme; nomi.checked = mappa.nomi;
  for (const {scelta} of stili) scelta.checked = scelta.value === mappa.stile;
  montagne.mostra(mappa.montagne); foreste.mostra(mappa.foreste);
  mostraStato();
  attesa.textContent = T.disegno;
  attesa.hidden = false;
  for (const b of esporta) b.disabled = true;
  // lascia comparire l'attesa prima del calcolo, che blocca la pagina per circa un secondo
  await new Promise(ok => setTimeout(ok, 30));
  if (mio !== turno) return;
  try {
    const {seme, forma, montagne, foreste} = mappa, chiave = JSON.stringify([seme, forma, montagne, foreste]);
    if (chiave !== chiaveTerreno) { terreno = Terreno.crea({seme, forma, montagne, foreste}); chiaveTerreno = chiave; }
    disegno = Disegno.disegna(terreno, mappa.stile, {nomi: mappa.nomi});
    mostraDisegno(disegno.svg, mappa.stile);
  } catch (e) {
    console.error(e);
    disegno = null; chiaveTerreno = '';
    foglio.replaceChildren();
    senzaPosto.hidden = true;
    attesa.textContent = annunci.textContent = T.nonDisegnata;
    return;
  }
  attesa.hidden = true;
  for (const b of esporta) b.disabled = false;
  senzaPosto.hidden = !disegno.senzaPosto.length;
  senzaPosto.replaceChildren(h('h2', {}, T.senzaPosto), h('ul', {}, disegno.senzaPosto.map(n => h('li', {}, n))));
  annunci.textContent = T.pronta(terreno.titolo);
  if (!vista) mostraVista(adatta(misure()));
}

/* ---------- zoom ---------- */

let vista = null, fermo = 0;
const misure = () => ({l: riquadro.clientWidth, a: riquadro.clientHeight, L: terreno?.W ?? 1200, A: terreno?.H ?? 840});
/** Durante il gesto si muove l'immagine già pronta; quando finisce, il browser la ridisegna nitida. */
function mostraVista(v) {
  vista = v;
  foglio.classList.add('mosso');
  foglio.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.k})`;
  clearTimeout(fermo);
  fermo = setTimeout(() => foglio.classList.remove('mosso'), 200);
}
const zoomAlCentro = f => { if (vista) mostraVista(ingrandisci(vista, f, riquadro.clientWidth / 2, riquadro.clientHeight / 2, misure())); };

function attivaZoom() {
  const dita = new Map(), punto = e => { const r = riquadro.getBoundingClientRect(); return [e.clientX - r.left - riquadro.clientLeft, e.clientY - r.top - riquadro.clientTop]; };
  riquadro.addEventListener('wheel', e => {
    if (!vista) return;
    e.preventDefault();
    const passo = e.deltaY * (e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? 400 : 1);
    mostraVista(ingrandisci(vista, Math.exp(-Math.max(-300, Math.min(300, passo)) * .002), ...punto(e), misure()));
  }, {passive: false});
  riquadro.addEventListener('pointerdown', e => {
    if (e.button) return;
    riquadro.setPointerCapture(e.pointerId);
    dita.set(e.pointerId, punto(e));
  });
  riquadro.addEventListener('pointermove', e => {
    if (!dita.has(e.pointerId) || !vista) return;
    const prima = [...dita.values()].slice(0, 2);
    dita.set(e.pointerId, punto(e));
    const dopo = [...dita.values()].slice(0, 2), centro = l => [0, 1].map(i => l.reduce((s, p) => s + p[i], 0) / l.length), a = centro(prima), b = centro(dopo);
    let v = sposta(vista, b[0] - a[0], b[1] - a[1], misure());
    if (dopo.length === 2) {
      const largo = l => Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) || 1;
      v = ingrandisci(v, largo(dopo) / largo(prima), ...b, misure());
    }
    mostraVista(v);
  });
  for (const fine of ['pointerup', 'pointercancel', 'lostpointercapture']) riquadro.addEventListener(fine, e => dita.delete(e.pointerId));
  riquadro.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !vista) return;
    const frecce = {ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80]}[e.key];
    if (frecce) mostraVista(sposta(vista, ...frecce, misure()));
    else if (e.key === '+' || e.key === '=') zoomAlCentro(1.25);
    else if (e.key === '-') zoomAlCentro(1 / 1.25);
    else if (e.key === '0') mostraVista(adatta(misure()));
    else return;
    e.preventDefault();
  });
  let vecchie = misure();
  new ResizeObserver(() => {
    const nuove = misure();
    if (vista && nuove.l && nuove.a) mostraVista(vista.k <= adatta(vecchie).k * 1.001 ? adatta(nuove) : limita(vista, nuove));
    vecchie = nuove;
  }).observe(riquadro);
}

/* ---------- file ---------- */

const TIPO_FILE = {types: [{description: T.file.tipo, accept: {'application/json': ['.json']}}]};
const conFile = () => 'showSaveFilePicker' in window && 'showOpenFilePicker' in window;

function mostraStato() {
  bottoneAnnulla.disabled = !storia.annullabile;
  bottoneRipeti.disabled = !storia.ripetibile;
  const s = T.statoFile;
  salvato.textContent = !suFile ? s.mai : suFile.testo !== scriviMappa(storia.attuale) ? s.no(suFile.nome) : suFile.scaricata ? s.scaricata(suFile.nome) : s.si(suFile.nome);
}

function scarica(blob, nome) {
  const url = URL.createObjectURL(blob);
  h('a', {href: url, download: nome}).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function salvaFile() {
  const testo = scriviMappa(storia.attuale), nome = nomeFile(terreno?.titolo ?? '', 'theatrum.json');
  if (!conFile()) {
    scarica(new Blob([testo], {type: 'application/json'}), nome);
    suFile = {nome, testo, scaricata: true};
    return mostraStato();
  }
  try {
    const f = await showSaveFilePicker({...TIPO_FILE, suggestedName: nome}), w = await f.createWritable();
    await w.write(testo);
    await w.close();
    suFile = {nome: f.name, testo};
    mostraStato();
  } catch (e) { if (e.name !== 'AbortError') { console.error(e); avverti(T.file.salvataggio, T.file.nonSalvato); } }
}

async function scegliFile() {
  if (!conFile()) return h('input', {type: 'file', accept: '.json,application/json', onchange: e => { if (e.target.files[0]) apriFile(e.target.files[0]); }}).click();
  try { await apriFile(await (await showOpenFilePicker(TIPO_FILE))[0].getFile()); } catch (e) {
    if (e.name !== 'AbortError') { console.error(e); avverti(T.file.titolo, T.file.nonApribile); }
  }
}

async function apriFile(file) {
  let letto;
  try { letto = leggiMappa(await file.text()); } catch (e) { return avverti(T.file.titolo, T.file.errori[e.codice] ?? T.file.nonApribile); }
  storia.cambia(letto.mappa);
  // se qualcosa è stato corretto, la mappa aperta non è uguale al file
  suFile = {nome: file.name, testo: letto.corretti.length ? '' : scriviMappa(letto.mappa)};
  aggiorna();
  const avvisi = [letto.corretti.length && T.file.corretti(letto.corretti.map(c => T.file.campi[c])), letto.altroMotore && T.file.motore].filter(Boolean);
  if (avvisi.length) avverti(T.file.titolo, ...avvisi);
}

function esportaSVG() { scarica(new Blob([disegno.svg], {type: 'image/svg+xml'}), nomeFile(terreno.titolo, 'svg')); }

async function esportaPNG() {
  const l = terreno.W * 2, a = terreno.H * 2, nome = nomeFile(terreno.titolo, 'png');
  const url = URL.createObjectURL(new Blob([disegno.svg.replace('<svg ', `<svg width="${l}" height="${a}" `)], {type: 'image/svg+xml'}));
  try {
    const img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('SVG non caricato')); img.src = url; });
    const c = h('canvas', {width: l, height: a});
    c.getContext('2d').drawImage(img, 0, 0, l, a);
    const blob = await new Promise(ok => c.toBlob(ok));
    if (!blob) throw new Error('PNG non creato');
    scarica(blob, nome);
  } catch (e) { console.error(e); avverti(T.file.esportazione, T.file.pngFallito); } finally { URL.revokeObjectURL(url); }
}

/* ---------- avvio ---------- */

componiPagina();
applicaTema();
scuro.addEventListener('change', applicaTema);
attivaZoom();
addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || document.querySelector('dialog[open]') || e.target === seme) return;
  const k = e.key.toLowerCase(), ripeti = k === 'y' || k === 'z' && e.shiftKey;
  if (k !== 'z' && !ripeti) return;
  e.preventDefault();
  if (ripeti) storia.ripeti(); else storia.annulla();
  aggiorna();
});
aggiorna();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(e => console.warn(e));

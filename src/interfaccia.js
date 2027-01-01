// Interfaccia: l'unico modulo che usa la pagina.
import {VERSIONE, T} from './testi.js';
import {Terreno} from './terreno.js';
import {Disegno} from './disegno.js';
import {nuovaMappa, conScelte, conModifica, conCitta, senzaCitta, senzaNomi, cambiaGeografia, leggiMappa, scriviMappa, nomeFile, semeACaso, Storia, SEME_MASSIMO, NOME_MASSIMO, ANGOLO_MASSIMO, CURVA_MASSIMA, DIMENSIONE_MINIMA, DIMENSIONE_MASSIMA} from './dati.js';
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

/** Chiede conferma: vero solo se si preme il pulsante che agisce. */
function chiedi({titolo, testo, si, no}) {
  return new Promise(ok => {
    const d = h('dialog', {'aria-labelledby': 'titolo-domanda', onclose: () => { d.remove(); ok(d.returnValue === 'si'); }},
      h('h2', {id: 'titolo-domanda'}, titolo), h('p', {}, testo), h('form', {method: 'dialog', class: 'fila'}, h('button', {value: 'no'}, no), h('button', {value: 'si', class: 'pri'}, si)));
    document.body.append(d);
    d.showModal();
  });
}

/* ---------- stato ---------- */

function ultimaMappa() {
  try { return leggiMappa(preferenza.leggi('mappa') ?? '').mappa; } catch { return nuovaMappa(); }
}
const storia = new Storia(ultimaMappa());
let terreno = null, chiaveTerreno = '';                 // geografia del seme
let carta = null, disegno = null;                      // la stessa con le modifiche a mano, e ciò che si vede ora
let scelto = null;                                     // {chiave, parte}: l'elemento scelto e che cosa se ne sposta
let suFile = null;                                     // {nome, testo, scaricata}: l'ultimo file aperto o salvato

/* ---------- comandi ---------- */

let domanda = false;
async function cambia(scelte) {
  if (domanda) return;
  fissaSpostamento();
  const mappa = storia.attuale;
  if (cambiaGeografia(mappa, scelte) && Object.keys(mappa.modifiche).length) {
    domanda = true;
    const si = await chiedi(T.nuovaGeografia);
    domanda = false;
    if (!si) return mostraComandi();
  }
  if (storia.cambia(conScelte(mappa, scelte))) aggiorna();
}
function passo(verso) {
  fissaSpostamento();
  if (!(verso === 'annulla' ? storia.annullabile : storia.ripetibile)) return;
  storia[verso]();
  aggiorna();
}
const forma = h('select', {onchange: () => cambia({forma: forma.value})}, Object.entries(Terreno.FORME).map(([k, n]) => h('option', {value: k}, n)));
const stili = Object.entries(T.stili).map(([k, n]) => {
  const scelta = h('input', {type: 'radio', name: 'stile', value: k, onchange: () => cambia({stile: k})});
  return {scelta, riga: h('label', {class: 'spunta'}, scelta, n)};
});
const seme = h('input', {maxlength: SEME_MASSIMO, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'aiuto-seme',
  onchange: () => cambia({seme: seme.value}), onkeydown: e => { if (e.key === 'Enter') cambia({seme: seme.value}); }});
const cursore = campo => {
  const valore = h('span', {'aria-hidden': 'true'}), barra = h('input', {type: 'range', min: 0, max: 10, oninput: () => { valore.textContent = barra.value; }, onchange: () => cambia({[campo]: +barra.value})});
  return {mostra: v => { barra.value = v; valore.textContent = v; }, riga: h('label', {}, h('span', {class: 'riga'}, T[campo], valore), barra)};
};
const montagne = cursore('montagne'), foreste = cursore('foreste'), acqua = cursore('acqua');
const nomi = h('input', {type: 'checkbox', onchange: () => cambia({nomi: nomi.checked})});
const senzaPosto = h('div', {hidden: true});
const bottoneAnnulla = bottone(T.annulla, () => passo('annulla'));
const bottoneRipeti = bottone(T.ripeti, () => passo('ripeti'));
const bottoneTema = bottone('', cambiaTema);
const esporta = [bottone(T.svg, esportaSVG), bottone(T.png, esportaPNG)];
const salvato = h('span', {id: 'salvato', class: 'mut'});
const annunci = h('p', {role: 'status', class: 'nascosto'});

/** Svuota prima la riga: un testo uguale al precedente altrimenti non verrebbe letto. */
let attesaAnnuncio = 0;
function annuncia(testo) {
  clearTimeout(attesaAnnuncio);
  annunci.textContent = '';
  attesaAnnuncio = setTimeout(() => { annunci.textContent = testo; }, 60);
}

const foglio = h('div', {id: 'foglio'});
const attesa = h('p', {id: 'attesa', hidden: true}, T.disegno);
const guida = h('p', {id: 'guida', hidden: true}, T.citta.guida);
const riquadro = h('div', {id: 'riquadro', tabindex: '0', role: 'group', 'aria-label': T.mappa}, foglio, attesa, guida);

function componiPagina() {
  document.body.append(
    h('a', {class: 'salta', href: '#riquadro', onclick: e => { e.preventDefault(); riquadro.focus(); }}, T.saltaAllaMappa),
    h('header', {}, h('h1', {}, T.app), bottoneAnnulla, bottoneRipeti, bottone(T.apri, scegliFile), bottone(T.salva, salvaFile), esporta, bottoneTema, salvato),
    h('main', {},
      h('section', {id: 'comandi', class: 'card', 'aria-label': T.comandi},
        h('fieldset', {}, h('legend', {}, T.stile), stili.map(s => s.riga)),
        h('label', {}, T.forma, forma), h('label', {}, T.seme, seme), h('p', {id: 'aiuto-seme', class: 'mut'}, T.semeAiuto),
        bottone(T.nuova, () => cambia({seme: semeACaso()}), {class: 'pri'}),
        montagne.riga, foreste.riga, acqua.riga, h('label', {class: 'spunta'}, nomi, T.nomi), pannello, senzaPosto),
      h('section', {id: 'tavola'}, riquadro, h('div', {id: 'zoom'},
        bottone('+', () => zoomAlCentro(1.5), {'aria-label': T.ingrandisci, title: T.ingrandisci}),
        bottone('−', () => zoomAlCentro(1 / 1.5), {'aria-label': T.rimpicciolisci, title: T.rimpicciolisci}),
        bottone(T.intera, () => mostraVista(adatta(misure())))))),
    h('footer', {}, h('span', {}, T.copyright), h('span', {}, T.versione(VERSIONE))), annunci);
}

/* ---------- elemento scelto ---------- */

const elemento = () => disegno?.elementi.find(e => e.chiave === scelto?.chiave) ?? null;
const modifica = cambi => { if (storia.cambia(conModifica(storia.attuale, scelto.chiave, cambi))) aggiorna(); };

function scegli(chiave, parte) {
  chiudiScrittura(true, false); // su uno schermo tattile il campo perde il cursore solo dopo, e il nome andrebbe all'elemento sbagliato
  fissaSpostamento();
  scelto = chiave ? {chiave, parte, voluta: parte} : null;
  const e = elemento();
  if (e) {
    if (!e.punto) scelto.parte = 'scritta'; else if (parte !== 'scritta' || !e.centro) scelto.parte = 'punto';
    annuncia(T.scelta(e.nome.trim() || e.originale.trim() || T.senzaNome));
  }
  mostraPannello();
  mostraScelta();
}

const etichetta = e => e.aggiunta ? e.nome.trim() || T.senzaNome : e.nome === e.originale ? e.nome : T.era(e.nome.trim() || T.senzaNome, e.originale);
const elenco = h('select', {onchange: () => scegli(elenco.value, 'punto')});
const nome = h('input', {type: 'text', maxlength: NOME_MASSIMO, autocomplete: 'off', onchange: confermaNome, onkeydown: e => { if (e.key === 'Enter') confermaNome(); }});
const dettagli = h('div', {class: 'colonna'});
const orfane = h('p', {class: 'mut'});
const togliTutto = bottone('', () => { fissaSpostamento(); if (storia.cambia({...storia.attuale, modifiche: {}})) aggiorna(); });
const bottoneCitta = bottone(T.citta.aggiungi, () => posa(!inPosa));
const tolte = h('div', {hidden: true}), nomiTolti = h('div', {hidden: true});
const pannello = h('div', {class: 'colonna'}, h('label', {}, T.elemento, elenco), dettagli, bottoneCitta, tolte, nomiTolti, orfane, togliTutto);

function rinominaScelto(testo) {
  const e = elemento(), v = testo.trim();
  if (e && v !== e.nome) { fissaSpostamento(); modifica({nome: !e.aggiunta && v === e.originale ? null : v}); }
}
function confermaNome() { rinominaScelto(nome.value); }

/* ---------- città aggiunte e tolte ---------- */

let inPosa = false; // il prossimo clic sulla mappa aggiunge una città
function posa(si) {
  inPosa = si;
  if (si) { scegli(null); annuncia(T.citta.guida); }
  guida.hidden = !si;
  riquadro.classList.toggle('posa', si);
  bottoneCitta.textContent = si ? T.citta.rinuncia : T.citta.aggiungi;
  if (si) riquadro.focus();
}
/** Aggiunge una città nel punto dato, in pixel del riquadro, e ne apre subito il nome. */
async function aggiungiCitta(x, y) {
  if (!carta || !vista) return;
  fissaSpostamento();
  posa(false);
  const punto = arrotonda([Math.max(14, Math.min(carta.W - 14, (x - vista.x) / vista.k)), Math.max(14, Math.min(carta.H - 14, (y - vista.y) / vista.k))]);
  const {mappa, chiave} = conCitta(storia.attuale, punto, Terreno.inventaNome(disegno.elementi.map(e => e.nome), semeACaso()));
  storia.cambia(mappa);
  scelto = {chiave, parte: 'punto'};
  await aggiorna();
  if (storia.attuale === mappa && scelto?.chiave === chiave) scriviSullaMappa();
}
function togliCitta() {
  const e = elemento();
  if (!e?.punto) return;
  annullaSpostamento();
  scelto = null;
  if (storia.cambia(senzaCitta(storia.attuale, e.chiave))) aggiorna().then(() => annuncia(T.citta.tolta(e.nome.trim() || T.senzaNome)));
  riquadro.focus({preventScroll: true});
}

/* ---------- eliminazione ---------- */

/** Elimina i nomi degli elementi dati; si rimettono da «Nomi eliminati» o con «Annulla». */
function eliminaNomi(elementi) {
  if (!elementi.length) return;
  annullaSpostamento();
  scelto = null;
  const nomi = elementi.map(e => e.nome.trim());
  if (storia.cambia(senzaNomi(storia.attuale, elementi.map(e => e.chiave)))) aggiorna().then(() => annuncia(T.elimina.fatto(nomi)));
}
/** Canc: di una città elimina il nome o la città intera, secondo la parte scelta. */
function eliminaScelto() {
  const e = elemento();
  if (!e) return;
  // un nome senza posto sposta la città, ma chi lo sceglie dall'elenco vuole eliminare il nome
  if (e.punto && scelto.parte === 'punto' && !(scelto.voluta === 'scritta' && !e.centro)) togliCitta();
  else if (e.nome.trim()) eliminaNomi([e]);
}

let menu = null;
function chiudiMenu(torna) {
  if (!menu) return;
  const m = menu;
  menu = null; // prima di togliere il menu, che perdendo il fuoco richiamerebbe questa funzione
  m.remove();
  if (torna) riquadro.focus({preventScroll: true});
}
/** Il menu dell'elemento scelto, nel punto dato della finestra. */
function apriMenu(x, y) {
  const e = elemento();
  if (!e) return;
  chiudiMenu(false);
  const voci = [[T.elimina.rinomina, scriviSullaMappa], e.nome.trim() && [T.elimina.nome, () => eliminaNomi([e])], e.punto && [T.citta.togli, togliCitta]].filter(Boolean)
    .map(([testo, azione]) => bottone(testo, () => { chiudiMenu(true); azione(); }, {role: 'menuitem', tabindex: '-1'}));
  menu = h('div', {id: 'menu', role: 'menu', 'aria-label': T.elimina.menu(e.nome.trim() || T.senzaNome),
    onfocusout: ev => { if (!menu?.contains(ev.relatedTarget)) chiudiMenu(false); }, oncontextmenu: ev => ev.preventDefault(),
    onkeydown: ev => {
      const ora = voci.indexOf(document.activeElement), verso = {ArrowDown: ora + 1, ArrowUp: ora - 1, Home: 0, End: -1}[ev.key];
      if (verso !== undefined) voci.at(verso % voci.length).focus();
      else if (ev.key === 'Escape' || ev.key === 'Tab') chiudiMenu(true);
      else return;
      ev.preventDefault();
      ev.stopPropagation();
    }}, voci);
  document.body.append(menu);
  menu.style.left = `${Math.max(4, Math.min(x, innerWidth - menu.offsetWidth - 4))}px`;
  menu.style.top = `${Math.max(4, Math.min(y, innerHeight - menu.offsetHeight - 4))}px`;
  voci[0].focus({preventScroll: true});
}

/* ---------- nome scritto sulla mappa ---------- */

let scrittura = null, chiudiScrittura = () => {}; // il campo aperto sopra la scritta
function scriviSullaMappa() {
  const e = elemento();
  if (!e || scrittura) return;
  fissaSpostamento();
  const chiudi = (conferma, torna) => {
    if (scrittura !== campo) return;
    scrittura = null; // prima di togliere il campo, che perdendo il cursore richiamerebbe questa funzione
    campo.remove();
    mostraScelta();
    if (torna) riquadro.focus({preventScroll: true});
    if (conferma) rinominaScelto(campo.value);
  };
  const campo = h('input', {type: 'text', id: 'scrittura', maxlength: NOME_MASSIMO, autocomplete: 'off', spellcheck: 'false', 'aria-label': T.nome, placeholder: e.originale,
    oninput: collocaScrittura, onblur: () => chiudi(true, false), onpointerdown: ev => ev.stopPropagation(), ondblclick: ev => ev.stopPropagation(),
    onkeydown: ev => {
      ev.stopPropagation(); // i tasti scrivono, non muovono la mappa
      if (ev.isComposing) return;
      if (ev.key === 'Enter') chiudi(true, true); else if (ev.key === 'Escape') chiudi(false, true);
    }});
  campo.value = e.nome;
  scrittura = campo;
  chiudiScrittura = chiudi;
  strato?.remove();
  strato = null;
  for (const x of segni(e.chiave)) if (!('punto' in x.dataset)) x.classList.add('via');
  riquadro.append(campo);
  collocaScrittura();
  campo.focus({preventScroll: true});
  campo.select();
}
/** Tiene il campo sopra la scritta, anche durante lo zoom, e dentro il riquadro. */
function collocaScrittura() {
  if (!scrittura) return;
  const suoi = segni(scelto.chiave), segno = suoi.find(x => !('punto' in x.dataset)) ?? suoi[0], q = riquadro.getBoundingClientRect(), {l, a} = misure();
  const r = segno?.getBoundingClientRect() ?? {left: q.left + l / 2, top: q.top + a / 2, width: 0, height: 0};
  const corpo = Math.max(16, Math.min(40, (parseFloat(segno?.getAttribute('font-size')) || 12) * vista.k)), s = scrittura.style;
  s.fontSize = `${corpo}px`;
  const w = Math.min(l - 8, Math.max(140, r.width + 24, (scrittura.value.length + 3) * corpo * .6));
  s.width = `${w}px`;
  s.left = `${Math.max(4, Math.min(l - w - 4, r.left - q.left + (r.width - w) / 2))}px`;
  s.top = `${Math.max(4, Math.min(a - scrittura.offsetHeight - 4, r.top - q.top + (r.height - scrittura.offsetHeight) / 2))}px`;
}

function sceltaImportanza(e) {
  const s = h('select', {id: 'importanza', onchange: () => {
    fissaSpostamento();
    const v = +s.value;
    modifica({rango: v === terreno.citta.find(c => c.chiave === e.chiave)?.rango ? null : v});
  }}, T.citta.ranghi.slice(0, terreno.mondo ? 2 : 3).map((t, k) => h('option', {value: k}, t)));
  s.value = e.rango;
  return h('label', {}, T.citta.importanza, s);
}

/** Un cursore per `angolo`, `curva` o `dimensione`: muovendolo si vede subito la scritta, lasciandolo la modifica entra nella mappa. */
function sceltaForma(e, campo, massimo, minimo = -massimo) {
  const ora = Math.max(minimo, Math.min(massimo, Math.round(e.forma[campo]))) || 0, dritta = campo === 'dimensione' || e.forma.dritta, base = campo === 'dimensione' ? 100 : 0, valore = h('span', {'aria-hidden': 'true'});
  const mostra = v => { valore.textContent = T.forme.misura[campo](v); barra.setAttribute('aria-valuetext', valore.textContent); };
  const barra = h('input', {id: campo, type: 'range', min: minimo, max: massimo, oninput: () => { mostra(barra.value); provaForma({[campo]: +barra.value}); },
    onchange: () => { fissaSpostamento(); const v = +barra.value; modifica({[campo]: v === base && dritta ? null : v}); }});
  barra.value = ora;
  mostra(ora);
  return h('label', {}, h('span', {class: 'riga'}, T.forme[campo], valore), barra);
}

function mostraPannello() {
  const e = elemento(), tutti = disegno?.elementi ?? [], m = storia.attuale.modifiche, fatte = Object.keys(m).length, note = new Set(tutti.map(x => x.chiave));
  const ordine = new Intl.Collator('it');
  elenco.replaceChildren(h('option', {value: ''}, T.nessuno), ...Object.entries(T.tipi).map(([tipo, titolo]) => {
    const suoi = tutti.filter(x => x.tipo === tipo).sort((a, b) => ordine.compare(a.nome, b.nome));
    return suoi.length ? h('optgroup', {label: titolo}, suoi.map(x => h('option', {value: x.chiave}, etichetta(x)))) : '';
  }));
  elenco.value = e?.chiave ?? '';
  togliTutto.hidden = !fatte;
  togliTutto.textContent = T.ripristinaTutto(fatte);
  const via = carta?.tolte ?? [];
  tolte.hidden = !via.length;
  tolte.replaceChildren(h('h2', {}, T.citta.tolte), h('ul', {}, via.map(c => h('li', {}, bottone(c.nome.trim() || c.originale, () => {
    fissaSpostamento();
    scelto = {chiave: c.chiave, parte: 'punto'};
    modifica({tolta: null});
  }, {class: 'nudo'})))));
  for (const c of via) note.add(c.chiave);
  const muti = tutti.filter(x => !x.nome.trim() && x.originale.trim() && !x.aggiunta);
  nomiTolti.hidden = !muti.length;
  nomiTolti.replaceChildren(h('h2', {}, T.elimina.elenco), h('ul', {}, muti.map(x => h('li', {}, bottone(x.originale, () => {
    fissaSpostamento();
    scelto = {chiave: x.chiave, parte: 'scritta'};
    modifica({nome: null});
  }, {class: 'nudo'})))));
  const perse = tutti.length ? Object.keys(m).filter(k => !note.has(k)) : [];
  orfane.hidden = !perse.length;
  orfane.textContent = `${T.orfane}: ${perse.map(k => m[k].nome || k.slice(k.indexOf('/') + 1)).join(', ')}.`;
  if (!e) return dettagli.replaceChildren(h('p', {class: 'mut'}, T.elementoAiuto));
  const sue = m[e.chiave] ?? {}, visibile = e.centro || e.punto;
  nome.value = e.nome;
  // il campo del nome non si ricrea, così non perde il cursore
  const campo = nome.closest('label') ?? h('label', {}, T.nome, nome), parti = [
    !e.nome.trim() && e.vicino && h('p', {class: 'mut'}, T.nomeVuoto),
    e.avviso && h('p', {class: 'avviso'}, T.avvisi[e.avviso]),
    e.vicino && !e.centro && e.nome.trim() && storia.attuale.nomi && [h('p', {class: 'avviso'}, T.nonPosto), bottone(T.metti, () => {
      scelto.parte = 'scritta';
      modifica({scritta: e.punto ? arrotonda([e.vicino[0] - e.punto[0], e.vicino[1] - e.punto[1]]) : arrotonda(e.vicino)});
    })],
    e.punto && e.centro && h('fieldset', {}, h('legend', {}, T.sposta), Object.entries(T.parti).map(([k, t]) => {
      const r = h('input', {type: 'radio', name: 'parte', value: k, onchange: () => { fissaSpostamento(); scelto.parte = k; mostraScelta(); }});
      r.checked = scelto.parte === k;
      return h('label', {class: 'spunta'}, r, t);
    })),
    e.punto && sceltaImportanza(e),
    e.forma && [sceltaForma(e, 'angolo', ANGOLO_MASSIMO), sceltaForma(e, 'curva', CURVA_MASSIMA), sceltaForma(e, 'dimensione', DIMENSIONE_MASSIMA, DIMENSIONE_MINIMA)],
    visibile && h('p', {class: 'mut'}, T.spostaAiuto),
    h('div', {class: 'fila'}, sue.nome !== undefined && !e.aggiunta && bottone(T.ripristinaNome, () => { fissaSpostamento(); modifica({nome: null}); }),
      e.aggiunta ? sue.scritta && bottone(T.citta.nomeVicino, () => { annullaSpostamento(); modifica({scritta: null}); })
        : (sue.punto || sue.scritta) && bottone(T.ripristinaPosto, () => { annullaSpostamento(); modifica({punto: null, scritta: null}); }),
      ['angolo', 'curva', 'dimensione'].some(k => sue[k] !== undefined) && bottone(T.forme.originale, () => { fissaSpostamento(); modifica({angolo: null, curva: null, dimensione: null}); }),
      e.nome.trim() && bottone(T.elimina.nome, () => eliminaNomi([e])),
      e.punto && bottone(T.citta.togli, togliCitta)),
  ].flat().filter(Boolean);
  const sceglieva = dettagli.contains(document.activeElement) && document.activeElement.id;
  if (dettagli.firstChild !== campo) dettagli.replaceChildren(campo);
  while (campo.nextSibling) campo.nextSibling.remove();
  dettagli.append(...parti);
  if (sceglieva) document.getElementById(sceglieva)?.focus();
}

/* L'elemento scelto sta in un secondo SVG sopra la mappa: mentre si sposta, la mappa non si ridisegna. */
const SVG = 'http://www.w3.org/2000/svg';
const segni = chiave => [...(foglio.firstElementChild?.querySelectorAll('[data-k]') ?? [])].filter(x => x.dataset.k === chiave);
let strato = null, spostamento = null, attesaTasti = 0;

function mostraScelta() {
  strato?.remove();
  strato = null;
  const e = elemento(), suoi = e ? segni(e.chiave) : [], mossi = suoi.filter(x => scelto.parte === 'punto' || !('punto' in x.dataset));
  for (const x of foglio.querySelectorAll('.via')) x.classList.remove('via');
  if (!mossi.length) return;
  strato = document.createElementNS(SVG, 'svg');
  for (const [k, v] of Object.entries({id: 'scelta', class: storia.attuale.stile, width: carta.W, height: carta.H, viewBox: `0 0 ${carta.W} ${carta.H}`, 'aria-hidden': 'true'})) strato.setAttribute(k, v);
  const g = document.createElementNS(SVG, 'g');
  for (const x of mossi) {
    const b = x.getBBox(), r = document.createElementNS(SVG, 'rect');
    for (const [k, v] of Object.entries({x: b.x - 3, y: b.y - 2, width: b.width + 6, height: b.height + 4, rx: 3})) r.setAttribute(k, v);
    const copia = x.cloneNode(true);
    copia.removeAttribute('data-k');
    g.append(copia, r);
  }
  strato.append(g);
  foglio.append(strato);
}

/** Mostra la scritta scelta con un'altra forma, senza ridisegnare la mappa. */
function provaForma(cambi) {
  const e = elemento(), testo = e && segni(e.chiave).find(x => x.localName === 'text');
  if (!strato || !testo || !e.forma) return;
  const nodo = (nome, attributi) => { const x = document.createElementNS(SVG, nome); for (const [k, v] of Object.entries(attributi)) x.setAttribute(k, v); return x; };
  if (cambi.dimensione) {
    const {centro: [x, y], forma: {dimensione, crescita}} = e, f = cambi.dimensione / dimensione, d = (cambi.dimensione - dimensione) / 100, copia = testo.cloneNode(true);
    copia.removeAttribute('data-k');
    copia.classList.remove('via');
    const g = nodo('g', {transform: `translate(${x + crescita[0] * d} ${y + crescita[1] * d}) scale(${f}) translate(${-x} ${-y})`});
    g.append(copia);
    strato.replaceChildren(g);
    return segni(e.chiave).forEach(x => x.classList.toggle('via', x === testo));
  }
  const g = nodo('g', {}), copia = testo.cloneNode(false), linea = nodo('textPath', {href: '#via-prova', startOffset: '50%', 'text-anchor': 'middle'});
  for (const k of ['data-k', 'x', 'y', 'text-anchor']) copia.removeAttribute(k);
  copia.classList.remove('via');
  linea.textContent = [...testo.querySelectorAll('tspan')].map(x => x.textContent).join(' ') || testo.textContent;
  copia.append(linea);
  g.append(nodo('path', {id: 'via-prova', fill: 'none', d: Disegno.linea(e.centro, {...e.forma, ...cambi})}), copia);
  strato.replaceChildren(g);
  for (const x of segni(e.chiave)) x.classList.toggle('via', x === testo);
}

const arrotonda = p => p.map(v => Math.round(v * 10) / 10);
function muovi(dx, dy) {
  if (!strato) return;
  spostamento = {dx: (spostamento?.dx ?? 0) + dx, dy: (spostamento?.dy ?? 0) + dy};
  strato.firstChild.setAttribute('transform', `translate(${spostamento.dx} ${spostamento.dy})`);
  for (const x of segni(scelto.chiave)) if (scelto.parte === 'punto' || !('punto' in x.dataset)) x.classList.add('via');
}
function annullaSpostamento() {
  clearTimeout(attesaTasti);
  if (!spostamento) return;
  spostamento = null;
  mostraScelta();
}
/** Scrive nella mappa lo spostamento in corso. */
function fissaSpostamento() {
  clearTimeout(attesaTasti);
  const s = spostamento, e = elemento();
  spostamento = null;
  if (!s || !e) return;
  const citta = scelto.parte === 'punto', da = citta ? e.punto : e.centro;
  const a = [Math.max(14, Math.min(carta.W - 14, da[0] + s.dx)), Math.max(14, Math.min(carta.H - 14, da[1] + s.dy))];
  modifica(citta ? {punto: arrotonda(a)} : {scritta: arrotonda(e.punto ? [a[0] - e.punto[0], a[1] - e.punto[1]] : a)});
}

/** L'elemento sotto il puntatore, o il più vicino entro pochi punti. */
function sotto(x, y, tolleranza) {
  let meglio = null;
  for (const s of foglio.firstElementChild?.querySelectorAll('[data-k]') ?? []) {
    const r = s.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)) + Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2) * .001;
    if (d <= tolleranza && (!meglio || d < meglio.d)) meglio = {d, chiave: s.dataset.k, parte: 'punto' in s.dataset ? 'punto' : 'scritta'};
  }
  return meglio;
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
  strato = null;
  riquadro.dataset.stile = stile;
  foglio.replaceChildren(document.importNode(e, true));
}

function mostraComandi() {
  const mappa = storia.attuale;
  forma.value = mappa.forma; seme.value = mappa.seme; nomi.checked = mappa.nomi;
  for (const {scelta} of stili) scelta.checked = scelta.value === mappa.stile;
  montagne.mostra(mappa.montagne); foreste.mostra(mappa.foreste); acqua.mostra(mappa.acqua);
}

/* Chi usa la tastiera non deve perdere il segno quando il pulsante premuto sparisce o si disattiva. */
let fuoco = null, eraNeiComandi = false;
const usabile = e => e.isConnected && !e.disabled && e.getClientRects().length > 0;
function rendiFuoco() {
  const prima = fuoco, ora = document.activeElement;
  fuoco = null;
  if (!prima || ora && ora !== document.body && usabile(ora)) return;
  const vicino = prima === bottoneAnnulla ? bottoneRipeti : prima === bottoneRipeti ? bottoneAnnulla : eraNeiComandi ? elenco : riquadro;
  const dove = usabile(prima) ? prima : usabile(vicino) ? vicino : riquadro;
  dove.focus({preventScroll: dove === riquadro});
}
let turno = 0;
async function aggiorna() {
  if (document.activeElement && document.activeElement !== document.body) { fuoco = document.activeElement; eraNeiComandi = Boolean(fuoco.closest('#comandi')); }
  const mappa = storia.attuale, mio = ++turno, {seme, forma, montagne, foreste, acqua} = mappa, chiave = JSON.stringify([seme, forma, montagne, foreste, acqua]);
  preferenza.scrivi('mappa', scriviMappa(mappa));
  mostraComandi();
  mostraStato();
  const nuova = chiave !== chiaveTerreno;
  attesa.textContent = T.disegno;
  attesa.hidden = chiave === chiaveTerreno; // le modifiche a mano si vedono quasi subito
  for (const b of esporta) b.disabled = true;
  // lascia comparire l'attesa prima del calcolo, che blocca la pagina per circa un secondo
  await new Promise(ok => setTimeout(ok, 30));
  if (mio !== turno) return;
  try {
    if (chiave !== chiaveTerreno) { terreno = Terreno.crea({seme, forma, montagne, foreste, acqua}); chiaveTerreno = chiave; }
    carta = Terreno.applica(terreno, mappa.modifiche);
    disegno = Disegno.disegna(carta, mappa.stile, {nomi: mappa.nomi});
    mostraDisegno(disegno.svg, mappa.stile);
  } catch (e) {
    console.error(e);
    disegno = carta = null; chiaveTerreno = '';
    foglio.replaceChildren();
    senzaPosto.hidden = true;
    attesa.hidden = false;
    attesa.textContent = T.nonDisegnata;
    annuncia(T.nonDisegnata);
    rendiFuoco();
    return;
  }
  attesa.hidden = true;
  for (const b of esporta) b.disabled = false;
  senzaPosto.hidden = !disegno.senzaPosto.length;
  const fuori = disegno.elementi.filter(e => e.vicino && e.nome.trim() && !e.centro);
  senzaPosto.replaceChildren(h('h2', {}, T.senzaPosto), h('ul', {class: 'voci'}, fuori.map(e => h('li', {class: 'voce'}, bottone(e.nome, () => scegli(e.chiave, 'scritta'), {class: 'nudo'}),
    bottone('✕', () => eliminaNomi([e]), {class: 'via-nome', 'aria-label': T.elimina.uno(e.nome), title: T.elimina.uno(e.nome)})))), fuori.length > 1 && bottone(T.elimina.tutti, () => eliminaNomi(fuori)));
  mostraPannello();
  mostraScelta();
  const e = elemento();
  annuncia(nuova ? T.pronta(carta.titolo) : e ? [T.aggiornata(e.nome.trim() || T.senzaNome), T.avvisi[e.avviso]].filter(Boolean).join(' ') : T.mappaAggiornata);
  rendiFuoco();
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
  collocaScrittura();
  clearTimeout(fermo);
  fermo = setTimeout(() => foglio.classList.remove('mosso'), 200);
}
const zoomAlCentro = f => { if (vista) mostraVista(ingrandisci(vista, f, riquadro.clientWidth / 2, riquadro.clientHeight / 2, misure())); };

function attivaZoom() {
  let tocco = null, trascina = false;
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
    if (dita.size > 1) { tocco = null; if (trascina) { trascina = false; annullaSpostamento(); } return; }
    fissaSpostamento();
    const s = sotto(e.clientX, e.clientY, e.pointerType === 'touch' ? 16 : 6);
    tocco = {x: e.clientX, y: e.clientY, s, mosso: false};
  });
  riquadro.addEventListener('pointermove', e => {
    if (!dita.has(e.pointerId) || !vista) return;
    if (tocco && !tocco.mosso) {
      if (Math.hypot(e.clientX - tocco.x, e.clientY - tocco.y) < 4) return;
      tocco.mosso = true;
      // si trascina solo ciò che è già stato scelto: altrimenti si sposta la mappa
      if (tocco.s && tocco.s.chiave === scelto?.chiave) {
        if (scelto.parte !== tocco.s.parte) scegli(scelto.chiave, tocco.s.parte);
        trascina = strato !== null;
      }
    }
    if (trascina) {
      const p = punto(e), q = dita.get(e.pointerId);
      dita.set(e.pointerId, p);
      return muovi((p[0] - q[0]) / vista.k, (p[1] - q[1]) / vista.k);
    }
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
  for (const fine of ['pointerup', 'pointercancel', 'lostpointercapture']) riquadro.addEventListener(fine, e => {
    if (!dita.delete(e.pointerId)) return;
    if (trascina) { trascina = false; if (fine === 'pointerup') fissaSpostamento(); else annullaSpostamento(); }
    else if (tocco && !tocco.mosso && fine === 'pointerup' && inPosa) aggiungiCitta(...punto(e));
    else if (tocco && !tocco.mosso && fine === 'pointerup') scegli(tocco.s?.chiave, tocco.s?.parte);
    tocco = null;
  });
  riquadro.addEventListener('contextmenu', e => {
    if (trascina || inPosa || scrittura) return;
    const s = sotto(e.clientX, e.clientY, tocco ? 16 : 6);
    if (!s) return;
    e.preventDefault();
    tocco = null; // una pressione lunga apre il menu e non sceglie altro
    scegli(s.chiave, s.parte);
    apriMenu(e.clientX, e.clientY);
  });
  riquadro.addEventListener('dblclick', e => {
    const s = sotto(e.clientX, e.clientY, 6);
    if (!s || inPosa) return;
    if (s.chiave !== scelto?.chiave) scegli(s.chiave, s.parte);
    scriviSullaMappa();
  });
  riquadro.addEventListener('keydown', e => {
    if ((e.key === 'ContextMenu' || e.key === 'F10' && e.shiftKey) && elemento() && !inPosa && !scrittura) {
      const r = (segni(scelto.chiave).at(-1) ?? riquadro).getBoundingClientRect();
      e.preventDefault();
      apriMenu(r.left, r.bottom + 4);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || !vista) return;
    const frecce = {ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80]}[e.key];
    if (frecce && e.shiftKey && strato) {
      muovi(-frecce[0] / 20, -frecce[1] / 20);
      clearTimeout(attesaTasti);
      attesaTasti = setTimeout(fissaSpostamento, 600);
    } else if (inPosa && e.key === 'Escape') posa(false);
    else if (inPosa && e.key === 'Enter') aggiungiCitta(riquadro.clientWidth / 2, riquadro.clientHeight / 2);
    else if (e.key === 'Escape') scegli(null);
    else if (e.key === 'Enter') scriviSullaMappa();
    else if (frecce) mostraVista(sposta(vista, ...frecce, misure()));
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
  fissaSpostamento();
  const testo = scriviMappa(storia.attuale), nome = nomeFile(carta?.titolo ?? '', 'theatrum.json');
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
  fissaSpostamento();
  storia.cambia(letto.mappa);
  // se qualcosa è stato corretto, la mappa aperta non è uguale al file
  suFile = {nome: file.name, testo: letto.corretti.length ? '' : scriviMappa(letto.mappa)};
  aggiorna();
  const avvisi = [letto.corretti.length && T.file.corretti(letto.corretti.map(c => T.file.campi[c])), letto.altroMotore && T.file.motore].filter(Boolean);
  if (avvisi.length) avverti(T.file.titolo, ...avvisi);
}

/** Il disegno senza i segni che servono solo a questa pagina. */
const daEsportare = () => disegno.svg.replace(/ data-(?:k|punto)="[^"]*"/g, '');
function esportaSVG() { scarica(new Blob([daEsportare()], {type: 'image/svg+xml'}), nomeFile(carta.titolo, 'svg')); }

async function esportaPNG() {
  const l = terreno.W * 2, a = terreno.H * 2, nome = nomeFile(carta.titolo, 'png');
  const url = URL.createObjectURL(new Blob([daEsportare().replace('<svg ', `<svg width="${l}" height="${a}" `)], {type: 'image/svg+xml'}));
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
  if (!(e.ctrlKey || e.metaKey) || e.altKey || document.querySelector('dialog[open]') || e.target.matches('input:not([type]), input[type=text]')) return;
  const k = e.key.toLowerCase(), ripeti = k === 'y' || k === 'z' && e.shiftKey;
  if (k !== 'z' && !ripeti) return;
  e.preventDefault();
  passo(ripeti ? 'ripeti' : 'annulla');
});
addEventListener('keydown', e => {
  // vale ovunque, così funziona anche dopo aver scelto un nome da un elenco; nei campi Canc cancella il testo
  if (e.key !== 'Delete' && e.key !== 'Backspace' || e.ctrlKey || e.metaKey || e.altKey || inPosa || menu || document.querySelector('dialog[open]') || e.target.matches('input:not([type=radio])') || !elemento()) return;
  e.preventDefault();
  eliminaScelto();
});
aggiorna();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(e => console.warn(e));

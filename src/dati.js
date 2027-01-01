// Dati della mappa: lettura, controllo e scrittura del formato descritto in FORMATO.md. Non usa la pagina.
import {Terreno, MOTORE} from './terreno.js';
import {Disegno} from './disegno.js';

export const FORMATO = 'theatrum-orbis';
export const VERSIONE_FORMATO = 2;
export const SEME_MASSIMO = 40;
export const NOME_MASSIMO = 60;

export const nuovaMappa = (scelte = {}) => ({
  formato: FORMATO, versioneFormato: VERSIONE_FORMATO, motore: MOTORE,
  seme: 'orbis', forma: 'costa', montagne: 5, foreste: 5, acqua: 5, stile: 'tolkien', nomi: true, modifiche: {}, ...scelte,
});

export const cambiaGeografia = (mappa, scelte) => ['seme', 'forma', 'montagne', 'foreste', 'acqua'].some(k => k in scelte && scelte[k] !== mappa[k]);

/** Applica delle scelte. Con un'altra geografia le modifiche a mano non hanno più oggetto, e il motore è quello attuale. */
export const conScelte = (mappa, scelte) => ({...mappa, ...scelte, ...(cambiaGeografia(mappa, scelte) && {motore: MOTORE, modifiche: {}})});

/** Cambia nome, `punto`, `scritta` o forma (`angolo`, `curva`, `dimensione`) di un elemento; null toglie la modifica e ripristina l'originale. */
export function conModifica(mappa, chiave, cambi) {
  const modifiche = {...mappa.modifiche}, resto = Object.entries({...modifiche[chiave], ...cambi}).filter(([, v]) => v !== null);
  delete modifiche[chiave];
  return {...mappa, modifiche: resto.length ? {...modifiche, [chiave]: Object.fromEntries(resto)} : modifiche};
}

/** Aggiunge una città; la sua chiave è casuale, così non torna mai a indicarne un'altra. */
export function conCitta(mappa, punto, nome) {
  let chiave;
  do chiave = Terreno.AGGIUNTA + semeACaso(); while (Object.hasOwn(mappa.modifiche, chiave));
  return {chiave, mappa: conModifica(mappa, chiave, {nome, punto})};
}
/** Toglie una città. Quelle della geografia lasciano un segno e si possono rimettere; quelle aggiunte spariscono. */
export function senzaCitta(mappa, chiave) {
  if (!chiave.startsWith(Terreno.AGGIUNTA)) return conModifica(mappa, chiave, {tolta: true});
  const {[chiave]: _, ...modifiche} = mappa.modifiche;
  return {...mappa, modifiche};
}

/** Elimina dei nomi: gli elementi restano sulla mappa, senza scritta. */
export const senzaNomi = (mappa, chiavi) => chiavi.reduce((m, k) => conModifica(m, k, {nome: ''}), mappa);

const oggetto = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const coppia = v => Array.isArray(v) && v.length === 2 && v.every(n => Number.isFinite(n) && Math.abs(n) < 5000);
/** Limiti di `dimensione`, in centesimi della misura del disegno. */
export const DIMENSIONE_MINIMA = 50, DIMENSIONE_MASSIMA = 200;
/** Limiti di `angolo`, in gradi, e di `curva`, in centesimi della lunghezza. */
export const ANGOLO_MASSIMO = 90, CURVA_MASSIMA = 50;
const entro = limite => v => Number.isFinite(v) && Math.abs(v) <= limite;
const REGOLE_MODIFICA = {nome: v => typeof v === 'string' && v.length <= NOME_MASSIMO, punto: coppia, scritta: coppia, rango: v => [0, 1, 2].includes(v), tolta: v => v === true, angolo: entro(ANGOLO_MASSIMO), curva: entro(CURVA_MASSIMA),
  dimensione: v => v >= DIMENSIONE_MINIMA && v <= DIMENSIONE_MASSIMA && Number.isFinite(v)};
/** Tiene le modifiche leggibili e quelle con campi sconosciuti; `intere` è falso se ne ha scartata qualche parte. */
function leggiModifiche(dati) {
  if (dati === undefined) return {modifiche: {}, intere: true};
  if (!oggetto(dati)) return {modifiche: {}, intere: false};
  let intere = true;
  const voci = Object.entries(dati).map(([chiave, m]) => {
    if (!oggetto(m)) { intere = false; return [chiave, {}]; }
    return [chiave, Object.fromEntries(Object.entries(m).filter(([k, v]) => !Object.hasOwn(REGOLE_MODIFICA, k) || REGOLE_MODIFICA[k](v) || (intere = false)))];
  });
  return {modifiche: Object.fromEntries(voci.filter(([, m]) => Object.keys(m).length)), intere};
}

const grado = v => Number.isInteger(v) && v >= 0 && v <= 10;
const REGOLE = {
  motore: v => Number.isInteger(v) && v > 0,
  seme: v => typeof v === 'string' && v.length <= SEME_MASSIMO,
  forma: v => Object.hasOwn(Terreno.FORME, v),
  montagne: grado, foreste: grado, acqua: grado,
  stile: v => Object.hasOwn(Disegno.STILI, v),
  nomi: v => typeof v === 'boolean',
};

export class ErroreFile extends Error {
  constructor(codice) { super(codice); this.codice = codice; }
}

/** Legge un file. `corretti` elenca i campi riportati al valore predefinito; quelli sconosciuti restano. */
export function leggiMappa(testo) {
  let dati;
  try { dati = JSON.parse(testo.replace(/^\uFEFF/, '')); } catch { throw new ErroreFile('json'); }
  if (dati === null || typeof dati !== 'object' || dati.formato !== FORMATO) throw new ErroreFile('formato');
  if (!Number.isInteger(dati.versioneFormato) || dati.versioneFormato < 1) throw new ErroreFile('formato');
  if (dati.versioneFormato > VERSIONE_FORMATO) throw new ErroreFile('futuro');
  const base = nuovaMappa(), mappa = {...base, ...dati}, corretti = [];
  for (const [campo, valido] of Object.entries(REGOLE)) if (!valido(dati[campo])) { mappa[campo] = base[campo]; corretti.push(campo); }
  mappa.versioneFormato = VERSIONE_FORMATO;
  // la versione 1 non aveva l'acqua: vale 5, che lascia la geografia com'era
  if (dati.versioneFormato < 2 && dati.acqua === undefined) corretti.splice(corretti.indexOf('acqua'), 1);
  const {modifiche, intere} = leggiModifiche(dati.modifiche);
  mappa.modifiche = modifiche;
  if (!intere) corretti.push('modifiche');
  return {mappa, corretti, altroMotore: mappa.motore !== MOTORE};
}

export const scriviMappa = mappa => JSON.stringify(mappa, null, 2) + '\n';

export const nomeFile = (titolo, estensione) => `${titolo.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'mappa'}.${estensione}`;

export const semeACaso = () => Math.random().toString(36).slice(2, 8).padEnd(6, '0');

/** Cambiamenti annullabili. Ogni passo è una mappa intera: sono poche righe di testo. */
export class Storia {
  #prima = []; #dopo = [];
  constructor(mappa) { this.attuale = mappa; }
  get annullabile() { return this.#prima.length > 0; }
  get ripetibile() { return this.#dopo.length > 0; }
  cambia(mappa) {
    if (scriviMappa(mappa) === scriviMappa(this.attuale)) return false;
    this.#prima.push(this.attuale); this.#dopo = []; this.attuale = mappa;
    return true;
  }
  annulla() { if (this.annullabile) { this.#dopo.push(this.attuale); this.attuale = this.#prima.pop(); } }
  ripeti() { if (this.ripetibile) { this.#prima.push(this.attuale); this.attuale = this.#dopo.pop(); } }
}

// Dati della mappa: lettura, controllo e scrittura del formato descritto in FORMATO.md. Non usa la pagina.
import {Terreno, MOTORE} from './terreno.js';
import {Disegno} from './disegno.js';

export const FORMATO = 'theatrum-orbis';
export const VERSIONE_FORMATO = 1;
export const SEME_MASSIMO = 40;

export const nuovaMappa = (scelte = {}) => ({
  formato: FORMATO, versioneFormato: VERSIONE_FORMATO, motore: MOTORE,
  seme: 'orbis', forma: 'costa', montagne: 5, foreste: 5, stile: 'tolkien', nomi: true, ...scelte,
});

/** Applica delle scelte. Se cambia la geografia, la mappa è opera del motore attuale. */
export function conScelte(mappa, scelte) {
  const nuova = {...mappa, ...scelte};
  if (['seme', 'forma', 'montagne', 'foreste'].some(k => nuova[k] !== mappa[k])) nuova.motore = MOTORE;
  return nuova;
}

const grado = v => Number.isInteger(v) && v >= 0 && v <= 10;
const REGOLE = {
  motore: v => Number.isInteger(v) && v > 0,
  seme: v => typeof v === 'string' && v.length <= SEME_MASSIMO,
  forma: v => Object.hasOwn(Terreno.FORME, v),
  montagne: grado, foreste: grado,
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

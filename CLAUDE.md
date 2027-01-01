# Theatrum Orbis

Mappe di mondi immaginari nello stile delle carte antiche, in quello di Tolkien e in uno fantascientifico.
App autonoma e leggera; il suo motore sarà incorporato in Orbis Fictus.

**Confine:** Theatrum Orbis contiene la mappa, Orbis Fictus il mondo (schede, relazioni, date), Arcana Narrativa la storia.
Non aggiungere qui descrizioni dei luoghi, cronologie o funzioni di scrittura.

Il formato dei dati è in `FORMATO.md`. È un contratto con Orbis Fictus: non modificarlo senza chiedere.

## Principi

1. **Leggerezza.** Se una funzione non serve a creare, correggere o consultare la mappa, proponila ma non realizzarla.
   Nessun limite fisso di peso, ma ogni aumento va giustificato.
2. **Tutto è modificabile a mano.** Nessun dato è bloccato perché generato o importato.
3. **L'app segnala, l'autore decide.** I controlli non impediscono mai di salvare.
4. **Nessuna perdita di dati.** Ogni cambiamento è annullabile, compresa l'apertura di un file; salvataggio su file.

## Tecnica

- HTML, CSS e JavaScript senza framework né dipendenze di esecuzione. Nessuna richiesta di rete, nessun account.
- Sorgenti in `src/`, composti da `build.py` (solo libreria standard di Python 3) in un unico `docs/index.html`.
- Non modificare mai `docs/` a mano.
- **Motore:** `calcolo.js` (funzioni matematiche), `terreno.js` (geografia), `futuro.js` (stile fantascientifico) e `disegno.js` (SVG come testo). Non usano la pagina, non hanno dipendenze e si modificano solo in questo repository.
- **Modifiche a mano:** si applicano sopra la geografia del seme (`Terreno.applica`) e non devono spostare gli altri elementi.
- **Stessa mappa in ogni browser:** nel motore niente `Math.sin`, `exp`, `log`, `hypot`, `pow` o `**`, che possono differire nell'ultima cifra. Usare `Calcolo`; una prova lo controlla.
- **Versione del motore:** `MOTORE` in `terreno.js` aumenta quando lo stesso seme, con le stesse scelte, dà un'altra geografia. Una prova lo ricorda.
- Logica dei dati e della vista separata dall'interfaccia: deve essere provabile senza browser.
- Prove in `test/` (`node --test`). Eseguirle dopo ogni modifica.
- La pagina vieta stili e script in linea (CSP). Il disegno non usa attributi `style`; il suo foglio di stile è applicato a parte.
- Tutto il testo inserito dall'utente o letto da file va trattato con escape prima di finire nell'SVG o nell'HTML.

### Convivenza con le altre app su GitHub Pages

Le app dello stesso account condividono l'origine `*.github.io`, quindi anche localStorage, IndexedDB e Cache Storage.

- Chiavi di localStorage con prefisso `theatrum-`.
- Cache del service worker con prefisso `theatrum-orbis-`; all'attivazione eliminare **solo** le cache con quel prefisso.
- Non leggere né scrivere i dati delle altre app.

## Interfaccia

- In italiano. Testi dell'interfaccia solo in `testi.js`; quelli scritti sulla mappa stanno nel motore, che deve bastare a sé stesso.
- Comandi a sinistra, mappa a destra; su schermi stretti una colonna sola.
- Tema chiaro e scuro, uso completo da tastiera, etichette leggibili da screen reader, contrasto WCAG AA.
- Aspetto coerente con Orbis Fictus: sobrio. Gli ornamenti stanno solo sulla mappa.
- Footer: a sinistra `Officina degli Enigmi – Copyright © 2027 by Alessandro Valli`, a destra `Theatrum Orbis <versione> · GPL-3.0`.

## Versioni

- Numero in `VERSIONE`, formato MAJOR.MINOR.PATCH: MINOR per ogni nuova funzione, PATCH per ogni correzione.
- Aggiornare `VERSIONE` e `CHANGELOG.md` a ogni modifica. La 1.0.0 la decide l'autore.
- Licenza GPL-3.0-or-later.

## Piano

| Versione | Contenuto |
|---|---|
| 0.1 | Sei forme, due stili, zoom, salvataggio e apertura su file |
| 0.2 | Nomi modificabili, città e scritte spostabili |
| 0.3 | Formato dei dati stabile, documentato come contratto |
| 0.4 | Città aggiunte, tolte e di importanza modificabile |
| 0.5 | Quantità d'acqua, formato versione 2 |
| 0.6 | Stile fantascientifico, anche per il planisfero |
| 0.7 | Correzioni dalle verifiche: Firefox, telefono, tastiera, contrasto |
| 0.8 | Nomi eliminabili con Canc, clic destro e dall'elenco |
| 1.0 | Prima versione definitiva; da qui la geografia non cambia più senza un nuovo `MOTORE` |
| 1.1 | Inclinazione e curvatura dei nomi |
| 1.2 | Dimensione dei nomi |
| Poi | Lettura delle schede di Orbis Fictus e assegnazione ai luoghi; integrazione in Orbis Fictus (modifica da fare in quel repository) |

Fuori dal piano finché l'autore non lo chiede: mappe costruite attorno alle schede, mappe regionali ricavate dal planisfero, altre proiezioni, simulazioni climatiche, funzioni di IA.

## Modo di lavorare

- Rispondere in italiano, in tono tecnico e diretto. Segnalare subito le idee inefficienti o sbagliate.
- Prima di una funzione nuova presentare un piano breve e attendere l'approvazione.
- Una funzione per volta, un commit per ogni modifica completa e provata.
- L'autore usa GitHub Desktop: preparare i commit, ma non eseguire push se non richiesto.
- Se qualcosa non è verificato, dirlo.

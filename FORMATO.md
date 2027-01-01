# Formato dei dati

**Stabile dalla versione 0.3.** È un contratto con Orbis Fictus: non si modifica senza l'approvazione dell'autore.

Un file `.theatrum.json` è un oggetto JSON in UTF-8. Non contiene il disegno, ma le scelte che lo ricreano.

```json
{
  "formato": "theatrum-orbis",
  "versioneFormato": 2,
  "motore": 1,
  "seme": "orbis",
  "forma": "costa",
  "montagne": 5,
  "foreste": 5,
  "acqua": 5,
  "stile": "tolkien",
  "nomi": true,
  "modifiche": {
    "citta/Toredria": {"nome": "Minas Alta", "punto": [704.5, 597.6]},
    "catene/Monti di Torona": {"scritta": [492.4, 778.9]},
    "citta/Korolne": {"tolta": true},
    "citta/#k3f9a2": {"nome": "Porto Lungo", "punto": [500, 300], "rango": 2}
  }
}
```

| Campo | Tipo | Significato |
|---|---|---|
| `formato` | `"theatrum-orbis"` | Riconosce il file. Obbligatorio |
| `versioneFormato` | intero, ora `2` | Versione di questo contratto. Obbligatorio |
| `motore` | intero positivo, ora `1` | Versione della geografia con cui la mappa è stata creata |
| `seme` | testo, al massimo 40 caratteri | Distingue maiuscole, accenti e spazi |
| `forma` | `costa`, `orientale`, `continente`, `interno`, `arcipelago`, `planisfero` | |
| `montagne`, `foreste`, `acqua` | interi da 0 a 10 | Con `acqua` a 5 la parte di mare la decide il seme |
| `stile` | `tolkien`, `antica`, `futura` | Cambia il disegno, non la geografia |
| `nomi` | vero o falso | Mostra i nomi |
| `modifiche` | oggetto, può mancare | Nomi e posti cambiati a mano |

I limiti di lunghezza contano le unità UTF-16, come `length` in JavaScript.

## Modifiche a mano

Ogni proprietà di `modifiche` riguarda un elemento. La chiave è `tipo/nome originale`, cioè il nome inventato dal seme, per esempio `citta/Tarovan`.
I tipi sono `titolo`, `continenti`, `stati`, `citta`, `mari`, `catene`, `boschi`, `laghi`, `fiumi`, `ignote`. Il valore può avere:

| Campo | Tipo | Significato |
|---|---|---|
| `nome` | testo, al massimo 60 caratteri | Nuovo nome. Vuoto: nessuna scritta |
| `punto` | `[x, y]` | Nuovo posto di una città |
| `scritta` | `[x, y]` | Centro della linea di base del nome. Per le città è la distanza dalla città, per gli altri un punto della mappa |
| `rango` | `0`, `1`, `2` | Importanza di una città: grande, media, piccola. Nel planisfero `2` vale `1` |
| `angolo` | numero da -90 a 90 | Inclinazione del nome in gradi, positiva in senso orario |
| `curva` | numero da -50 a 50 | Altezza dell'arco in centesimi della sua corda, cioè della distanza fra i capi della linea di base. Positiva: arco verso l'alto |
| `dimensione` | numero da 50 a 200 | Grandezza del nome in centesimi di quella del disegno. Predefinito: 100 |
| `tolta` | `true` | La città non compare sulla mappa. Le altre sue modifiche si conservano |

`angolo` e `curva` (app dalla 1.1) lasciano fermo il centro del nome. Se ne manca uno vale quello del disegno; con entrambi a 0 il nome è dritto. Non valgono per il titolo.

`dimensione` (app dalla 1.2) cambia solo il nome: il segno di una città dipende da `rango`. Il centro resta fermo; il nome accanto a una città senza `scritta` cresce dalla parte opposta al segno. Non vale per il titolo.

### Città aggiunte

Una città che la geografia non prevede ha la chiave `citta/#` seguita da un identificativo casuale di lettere e cifre, che nessun nome inventato può avere. L'identificativo di una città eliminata non si riusa.
Serve almeno `punto`: senza, la modifica si conserva ma non compare sulla mappa. Senza `nome` la città non ha scritta; senza `rango` vale `1`.

Le misure sono quelle del disegno: 1200 di larghezza, 840 di altezza, origine in alto a sinistra. Sono ammessi valori fra -5000 e 5000, estremi esclusi.
Una modifica che non trova il suo elemento si conserva e l'app la elenca.

## Che cosa è garantito

- **Stessa mappa.** `motore`, `seme`, `forma`, `montagne`, `foreste` e `acqua` determinano la geografia: posti, confini, fiumi e nomi originali. Il risultato è lo stesso in ogni browser.
- **Chiavi fisse.** La chiave di un elemento non cambia quando cambiano il suo nome, il suo posto o lo stile, ed è unica nella mappa. Un luogo però può mancare, se l'autore toglie la città. Un'altra app può usarla per indicare un luogo. Vale finché non cambia uno dei sei campi qui sopra.
- **Disegno libero.** L'aspetto (tratti, colori, posizione automatica delle scritte) può cambiare fra una versione e l'altra dell'app senza che cambi `motore`.

Il seme da solo non basta: con un `motore` diverso la geografia può cambiare. L'app contiene solo il motore attuale: apre comunque il file e avvisa.

## Regole di lettura

- Si rifiuta un file che non è JSON, che non ha `formato` e `versioneFormato` validi o che ha una `versioneFormato` maggiore di quella nota.
- Un campo mancante o non valido prende il valore predefinito (quelli dell'esempio, senza modifiche) e l'app lo segnala. Solo `modifiche` può mancare senza segnalazione.
- Di una modifica si scartano solo le parti non valide, e l'app lo segnala.
- I campi sconosciuti si conservano così come sono, anche dentro una modifica.
- L'apertura non cambia il file.

## Come può cambiare

- Un campo facoltativo nuovo, che le versioni precedenti possono ignorare e conservare, non aumenta `versioneFormato`.
- Un campo tolto, rinominato, con un altro significato o con nuovi valori ammessi la aumenta. L'app continua a leggere le versioni precedenti.
- Un'altra geografia a parità di scelte aumenta `motore`, non `versioneFormato`.

### Versioni

- **1** (app dalla 0.1 alla 0.4): senza `acqua`. Si legge come `acqua` a 5, senza segnalazione, e dà la stessa mappa di allora.
- **2** (app dalla 0.5): aggiunge `acqua` e lo stile `futura`. Un file aperto si salva sempre nella versione attuale.

## Uso da altre app

Chi incorpora una mappa conserva l'oggetto intero, compresi i campi che non conosce, e per disegnarla usa il motore di questo repository senza modificarlo.

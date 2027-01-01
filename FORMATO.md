# Formato dei dati

**Provvisorio.** Diventa stabile con la versione 0.3; fino ad allora può cambiare.

Un file `.theatrum.json` è un oggetto JSON in UTF-8. Non contiene il disegno, ma le scelte che lo ricreano.

| Campo | Tipo | Significato |
|---|---|---|
| `formato` | `"theatrum-orbis"` | Riconosce il file |
| `versioneFormato` | intero, ora `1` | Una versione maggiore di quella nota non viene aperta |
| `motore` | intero, ora `1` | Versione della geografia con cui la mappa è stata creata |
| `seme` | testo, al massimo 40 caratteri | Lo stesso seme ricrea la stessa mappa |
| `forma` | `costa`, `orientale`, `continente`, `interno`, `arcipelago`, `planisfero` | |
| `montagne`, `foreste` | interi da 0 a 10 | |
| `stile` | `tolkien`, `antica` | Cambia il disegno, non la geografia |
| `nomi` | vero o falso | Mostra i nomi |
| `modifiche` | oggetto, può mancare | Nomi e posti cambiati a mano |

## Modifiche a mano

Ogni proprietà di `modifiche` riguarda un elemento. La chiave è `tipo/nome originale`, cioè il nome inventato dal seme, per esempio `citta/Tarovan`.
I tipi sono `titolo`, `continenti`, `stati`, `citta`, `mari`, `catene`, `boschi`, `laghi`, `fiumi`, `ignote`. Il valore può avere:

| Campo | Tipo | Significato |
|---|---|---|
| `nome` | testo, al massimo 60 caratteri | Nuovo nome. Vuoto: nessuna scritta |
| `punto` | `[x, y]` | Nuovo posto di una città |
| `scritta` | `[x, y]` | Centro della linea di base del nome. Per le città è la distanza dalla città, per gli altri un punto della mappa |

Le misure sono quelle del disegno: 1200 di larghezza, 840 di altezza, origine in alto a sinistra.
Una modifica che non trova il suo elemento si conserva e l'app la elenca.

## Regole di lettura

- Un campo mancante o non valido prende il valore predefinito e l'app lo segnala.
- I campi sconosciuti si conservano così come sono.
- Il seme da solo non basta: con un `motore` diverso la geografia può cambiare. L'app apre comunque il file e avvisa.

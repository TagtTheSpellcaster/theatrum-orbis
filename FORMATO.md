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

- Un campo mancante o non valido prende il valore predefinito e l'app lo segnala.
- I campi sconosciuti si conservano così come sono.
- Il seme da solo non basta: con un `motore` diverso la geografia può cambiare. L'app apre comunque il file e avvisa.

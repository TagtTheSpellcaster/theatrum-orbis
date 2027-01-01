# Theatrum Orbis

Mappe di mondi immaginari, nello stile delle carte antiche o in quello di Tolkien.
Il nome viene dal *Theatrum Orbis Terrarum* di Abramo Ortelio (1570), da cui il planisfero riprende la proiezione ovale.

## Uso

Apri `docs/index.html` nel browser. Non servono account né connessione.

- **Mappa:** scegli forma, stile, monti e boschi. «Nuova mappa» cambia il seme; lo stesso seme, con le stesse scelte, ricrea la stessa mappa.
- **Zoom:** rotella o due dita per ingrandire, trascinamento per spostarsi. Da tastiera, sulla mappa: `+`, `-`, frecce, `0` per vederla intera.
- **Annulla e ripeti:** `Ctrl+Z` e `Ctrl+Maiusc+Z`, fino alla chiusura della pagina.
- **Salvataggio:** «Salva file» scrive un piccolo `.theatrum.json` con le scelte che ricreano la mappa. L'ultima mappa resta anche nel browser, ma cancellare i dati del sito la elimina.
- **Esportazione:** SVG, oppure PNG da 2400 × 1680 punti.

## Limiti

- I nomi sono inventati e per ora non si modificano.
- Qualche nome può restare senza posto: è elencato accanto ai comandi.
- Nel planisfero una terra che tocca il bordo prosegue dall'altra parte, ma monti, fiumi e confini non combaciano.
- I caratteri sono quelli del sistema: dove manca Palatino l'aspetto cambia.

## Sviluppo

Sorgenti in `src/`, uniti da `python build.py` in `docs/`. Prove: `node --test`.
Regole del progetto in `CLAUDE.md`, formato dei file in `FORMATO.md`.

Licenza GPL-3.0-or-later.

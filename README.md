# Theatrum Orbis

Mappe di mondi immaginari, nello stile delle carte antiche, in quello di Tolkien o come scansioni fantascientifiche.
Il nome viene dal *Theatrum Orbis Terrarum* di Abramo Ortelio (1570), da cui il planisfero riprende la proiezione ovale.

## Uso

Apri `docs/index.html` nel browser. Non servono account né connessione.

- **Mappa:** scegli forma, stile, monti, boschi e acqua. «Nuova mappa» cambia il seme; lo stesso seme, con le stesse scelte, ricrea la stessa mappa, in ogni browser.
- **Zoom:** rotella o due dita per ingrandire, trascinamento per spostarsi. Da tastiera, sulla mappa: `+`, `-`, frecce, `0` per vederla intera.
- **Nomi e posti:** scegli un elemento con un clic o dall'elenco «Elemento», poi trascinalo. Con un doppio clic ne scrivi il nome direttamente sulla mappa: `Invio` conferma, `Esc` rinuncia. Da tastiera: `Maiusc` e frecce per spostare, `Invio` per il nome, `Esc` per lasciare la scelta. Le strade seguono le città.
- **Forma dei nomi:** «Inclinazione», «Curvatura» e «Dimensione» cambiano la forma del nome scelto, tranne il titolo; «Forma originale» la ripristina.
- **Città:** «Aggiungi una città» la mette dove fai clic e ne apre il nome. Di ogni città si può cambiare l'importanza; «Elimina la città» la toglie, e dall'elenco delle città eliminate si può rimettere.
- **Eliminare:** un clic e `Canc`, oppure clic destro. Per le città, sul nome si elimina il nome, sul simbolo la città. I nomi senza posto si eliminano dal loro elenco; quelli eliminati si possono rimettere.
- **Annulla e ripeti:** `Ctrl+Z` e `Ctrl+Maiusc+Z`, fino alla chiusura della pagina.
- **Salvataggio:** «Salva file» scrive un piccolo `.theatrum.json` con le scelte che ricreano la mappa. L'ultima mappa resta anche nel browser, ma cancellare i dati del sito la elimina.
- **Esportazione:** SVG, oppure PNG da 2400 × 1680 punti.

## Limiti

- Le modifiche a mano valgono per una geografia: cambiando seme, forma, monti, boschi o acqua si perdono, dopo una conferma.
- I confini degli stati non seguono le capitali spostate o tolte, e una città grande aggiunta a mano non crea uno stato.
- Qualche nome può restare senza posto: è elencato accanto ai comandi e si mette sulla mappa a mano.
- Nel planisfero una terra che tocca il bordo prosegue dall'altra parte, ma monti, fiumi e confini non combaciano.
- I caratteri sono quelli del sistema: dove mancano Palatino o, per lo stile fantascientifico, Bahnschrift, l'aspetto cambia.
- Nello stile fantascientifico le percentuali di acque, boschi e ghiacci sono misurate sulla mappa disegnata, che non conserva le aree reali.

## Sviluppo

Sorgenti in `src/`, uniti da `python build.py` in `docs/`. Prove: `node --test`.
Regole del progetto in `CLAUDE.md`, formato dei file in `FORMATO.md`.

Licenza GPL-3.0-or-later.

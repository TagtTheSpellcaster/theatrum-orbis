# Modifiche

## 1.2.0 – 2027-01-01

- Ogni nome, tranne il titolo, si può rimpicciolire fino alla metà o ingrandire fino al doppio con il cursore «Dimensione». Il segno di una città non cambia: dipende dall'importanza. Gli altri nomi restano dove sono, quindi uno ingrandito può coprirli.
- «Forma originale» riporta anche la dimensione a quella del programma.
- Nel formato, le modifiche hanno il campo facoltativo `dimensione`; `versioneFormato` resta 2. Geografia e disegni delle mappe esistenti non cambiano.

## 1.1.0 – 2027-01-01

- Ogni nome, tranne il titolo, si può inclinare e curvare con i cursori «Inclinazione» e «Curvatura». Il risultato si vede mentre li si muove; «Forma originale» torna al disegno del programma.
- Un nome su due righe, come quello di alcuni boschi, passa su una riga quando si inclina o si curva.
- Nel formato, le modifiche hanno i campi facoltativi `angolo` e `curva`; `versioneFormato` resta 2 e le versioni precedenti li conservano. Geografia e disegni delle mappe esistenti non cambiano.

## 1.0.1 – 2027-01-01

- Le mappe si creano e si ridisegnano più in fretta, soprattutto cambiando stile e nello stile fantascientifico. Geografia e disegni sono identici a quelli della 1.0.0.
- Su uno schermo tattile, toccare un altro elemento mentre si scrive un nome sulla mappa non dà più quel nome all'elemento sbagliato.
- `Ctrl+Z` senza nulla da annullare non ridisegna più la mappa.

## 1.0.0 – 2027-01-01

Prima versione definitiva. Le funzioni sono quelle della 0.8.0.

- Da qui la geografia non cambia più senza un nuovo numero di motore: gli stessi valori ricreano la stessa mappa. Le prove lo controllano anche con monti, boschi e acqua diversi da 5.

## 0.8.0 – 2027-01-01

- Ogni nome si elimina con un clic e `Canc`, oppure con il clic destro e «Elimina il nome». Per le città conta dove si fa clic: sul nome si elimina il nome, sul simbolo la città.
- I nomi senza posto sulla mappa si eliminano dal loro elenco, uno alla volta o tutti insieme.
- I nomi eliminati restano in un elenco e si rimettono con un clic.
- Il menu del clic destro permette anche di cambiare nome e di eliminare una città. Si apre pure con una pressione lunga o con il tasto Menu.

## 0.7.0 – 2027-01-01

Verifiche in Firefox, da sola tastiera e sui contrasti, con queste correzioni:

- I cursori di monti, boschi e acqua hanno un'etichetta leggibile dai lettori di schermo.
- Da tastiera non si perde più il segno quando il pulsante premuto sparisce o si disattiva.
- I lettori di schermo annunciano quale elemento è cambiato, e se una città finisce in mare o in un lago.
- Nel tema scuro si legge bene il testo selezionato mentre si scrive un nome sulla mappa.
- Più contrasto per il riquadro dell'elemento scelto e per i nomi sui ghiacci nello stile fantascientifico.

## 0.6.0 – 2027-01-01

- Nuovo stile «Fantascientifica»: coste luminose, curve di livello e di profondità, griglia con coordinate, dati misurati sulla mappa.
- Il planisfero in questo stile è una vista orbitale, con la stessa sagoma ovale: nomi, città e modifiche restano al loro posto cambiando stile.
- Nel formato, `stile` ammette `futura`, che fa parte della versione 2.

## 0.5.0 – 2027-01-01

- Nuovo cursore «Acqua»: sotto il 5 emergono terre, sopra il mare le sommerge. Agli estremi ogni forma resta riconoscibile.
- Con l'acqua a 5 le mappe sono quelle delle versioni precedenti.
- Il formato passa alla versione 2, con il campo `acqua`. I file precedenti si aprono come prima; la 0.4 e le versioni più vecchie non aprono quelli nuovi.

## 0.4.0 – 2027-01-01

- Si possono aggiungere città, con un clic sulla mappa o da tastiera. Nascono con un nome inventato, subito modificabile.
- Si possono togliere le città, anche con `Canc`, e rimettere quelle della geografia.
- Di ogni città si può scegliere l'importanza: grande, media o piccola.
- Le strade si adattano alle città aggiunte e tolte; il resto della mappa resta fermo.
- Nel formato, le modifiche hanno i campi facoltativi `rango` e `tolta` e le chiavi `citta/#…`. I file precedenti si aprono come prima.

## 0.3.0 – 2027-01-01

- Il formato dei file è stabile e documentato come contratto in `FORMATO.md`. I file della 0.1 e della 0.2 si aprono come prima.
- Lo stesso seme dà la stessa mappa in ogni browser: il motore non usa più le funzioni matematiche del browser, che possono differire nelle ultime cifre. Le mappe restano quelle della 0.2.

## 0.2.1 – 2027-01-01

- Il doppio clic su un nome o su una città apre la scrittura sulla mappa, al posto del nome, invece di rimandare ai comandi. Da tastiera basta `Invio`.

## 0.2.0 – 2027-01-01

- Ogni nome si può cambiare, compreso il titolo: l'elemento si sceglie con un clic sulla mappa o da un elenco.
- Città e scritte si spostano trascinandole o da tastiera. Il resto della mappa resta fermo.
- Le strade seguono le città spostate. Una città in mare o in un lago si può lasciare dov'è: l'app lo segnala.
- I nomi rimasti senza posto si possono mettere sulla mappa a mano.
- Ogni elemento può tornare al nome e al posto originali; le modifiche si tolgono anche tutte insieme.
- Cambiare seme, forma, monti o boschi elimina le modifiche a mano: l'app chiede conferma e «Annulla» le riporta.
- Il formato ha il nuovo campo `modifiche`. I file della 0.1 si aprono come prima.
- La geografia è la stessa della 0.1; cambia soltanto qualche tratto di penna in monti, alberi e colline.

## 0.1.0 – 2027-01-01

Prima versione, nata dal prototipo di Orbis Fictus.

- Sei forme: costa occidentale e orientale, continente, mare interno, arcipelago e planisfero nell'ovale di Ortelio.
- Due stili, Tolkien e mappa antica, sulla stessa geografia.
- Zoom e spostamento con mouse, dita e tastiera.
- Salvataggio e apertura su file `.theatrum.json`; esportazione in SVG e PNG.
- Ogni cambiamento si annulla e si ripete, compresa l'apertura di un file. L'ultima mappa si ritrova alla riapertura.

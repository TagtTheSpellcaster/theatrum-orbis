// Testi dell'interfaccia. Quelli scritti sulla mappa stanno nel motore.
export const VERSIONE = '{{VERSIONE}}';

export const T = {
  app: 'Theatrum Orbis',
  copyright: 'Officina degli Enigmi – Copyright © 2027 by Alessandro Valli',
  versione: v => `Theatrum Orbis ${v} · GPL-3.0`,
  saltaAllaMappa: 'Salta alla mappa',
  annulla: 'Annulla', ripeti: 'Ripeti', chiudi: 'Chiudi',
  apri: 'Apri file', salva: 'Salva file', svg: 'Esporta SVG', png: 'Esporta PNG',
  tema: {auto: 'Tema: automatico', chiaro: 'Tema: chiaro', scuro: 'Tema: scuro'},
  comandi: 'Comandi della mappa', forma: 'Forma', stile: 'Stile', seme: 'Seme', nuova: 'Nuova mappa',
  semeAiuto: 'Lo stesso seme, con le stesse scelte, ricrea la stessa mappa.',
  montagne: 'Monti', foreste: 'Boschi', nomi: 'Mostra i nomi',
  stili: {tolkien: 'Tolkien', antica: 'Mappa antica'},
  mappa: 'Mappa. Più e meno per lo zoom, frecce per spostarsi, zero per vederla intera.',
  ingrandisci: 'Ingrandisci', rimpicciolisci: 'Rimpicciolisci', intera: 'Mappa intera',
  disegno: 'Disegno la mappa…',
  pronta: titolo => `Mappa di ${titolo} pronta.`,
  nonDisegnata: 'Questa mappa non si può disegnare. Annulla l’ultima modifica o cambia seme.',
  senzaPosto: 'Nomi senza posto sulla mappa',
  statoFile: {mai: 'Non salvata su file', si: nome => `Salvata in ${nome}`, no: nome => `Modificata dopo ${nome}`, scaricata: nome => `Scaricata come ${nome}`},
  file: {
    titolo: 'Apertura del file', tipo: 'Mappa di Theatrum Orbis', salvataggio: 'Salvataggio', esportazione: 'Esportazione',
    nonApribile: 'Il file non si può aprire.', nonSalvato: 'Il file non è stato salvato.', pngFallito: 'L’immagine PNG non è stata creata. Prova con l’SVG.',
    errori: {json: 'Il file non contiene dati leggibili.', formato: 'Il file non è una mappa di Theatrum Orbis.', futuro: 'Il file viene da una versione più recente dell’app. Aggiornala per aprirlo.'},
    corretti: campi => `Alcune scelte mancavano o non erano valide e hanno preso il valore predefinito: ${campi.join(', ')}. Il file non è stato modificato.`,
    motore: 'La mappa è stata creata con un’altra versione del motore: la geografia può essere diversa. Il file non è stato modificato.',
    campi: {motore: 'versione del motore', seme: 'seme', forma: 'forma', montagne: 'monti', foreste: 'boschi', stile: 'stile', nomi: 'nomi'},
  },
};

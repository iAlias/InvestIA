// Definizione delle cinque tappe del percorso guidato.
// Ogni tappa è una schermata; le domande di tolleranza e capacità producono
// punteggi da 0 a 3 che confluiscono nel calcolo del profilo.

export const TAPPE = [
  {
    id: 'motivo',
    titolo: 'Perché sei qui',
    sottotitolo: 'Partiamo da dove sono i tuoi soldi oggi.',
    campi: [
      { id: 'importoFermo', etichetta: 'Quanto hai fermo sul conto?', tipo: 'euro', default: 10000 },
      { id: 'anniFermo', etichetta: 'Da quanti anni è fermo?', tipo: 'numero', default: 3, minimo: 0, massimo: 40 },
    ],
  },
  {
    id: 'orizzonte',
    titolo: 'Orizzonte temporale',
    sottotitolo: 'Fra quanto potrebbero servirti questi soldi?',
    domande: [
      {
        id: 'orizzonte',
        testo: 'Fra quanto pensi di avere bisogno di questo capitale?',
        opzioni: [
          { testo: 'Meno di 2 anni', punteggio: 0, descrizione: 'Serve quasi subito: va protetto.' },
          { testo: 'Da 2 a 5 anni', punteggio: 1, descrizione: 'C\'è poco margine per assorbire i cali.' },
          { testo: 'Da 5 a 10 anni', punteggio: 2, descrizione: 'Si può accettare qualche anno storto.' },
          { testo: 'Più di 10 anni', punteggio: 3, descrizione: 'Il tempo è dalla tua parte.' },
        ],
      },
    ],
  },
  {
    id: 'tolleranza',
    titolo: 'Tolleranza al rischio',
    sottotitolo: 'Come reagiresti se il mercato scendesse?',
    domande: [
      {
        id: 'tolleranza',
        testo: 'Hai investito 10.000 €. Un anno dopo valgono 6.500 €. Cosa fai?',
        opzioni: [
          { testo: 'Vendo tutto subito: non dormo la notte', punteggio: 0, descrizione: 'Le oscillazioni ti pesano molto.' },
          { testo: 'Vendo una parte per stare più tranquillo', punteggio: 1, descrizione: 'Preferisci limitare l\'esposizione.' },
          { testo: 'Non tocco nulla e aspetto', punteggio: 2, descrizione: 'Accetti i cali come parte del gioco.' },
          { testo: 'Compro di più: è un\'occasione', punteggio: 3, descrizione: 'Vedi il calo come un\'opportunità.' },
        ],
      },
    ],
  },
  {
    id: 'capacita',
    titolo: 'Capacità di rischio',
    sottotitolo: 'Quanto rischio puoi permetterti davvero?',
    domande: [
      {
        id: 'fondoEmergenza',
        testo: 'Hai un fondo di emergenza per le spese impreviste?',
        opzioni: [
          { testo: 'No, niente da parte', punteggio: 0 },
          { testo: 'Meno di 3 mesi di spese', punteggio: 1 },
          { testo: 'Da 3 a 6 mesi di spese', punteggio: 2 },
          { testo: 'Più di 6 mesi di spese', punteggio: 3 },
        ],
      },
      {
        id: 'stabilitaReddito',
        testo: 'Quanto è stabile la tua fonte di reddito?',
        opzioni: [
          { testo: 'Molto incerta o assente', punteggio: 0 },
          { testo: 'Abbastanza variabile', punteggio: 1 },
          { testo: 'Stabile, con qualche rischio', punteggio: 2 },
          { testo: 'Molto stabile', punteggio: 3 },
        ],
      },
      {
        id: 'debiti',
        testo: 'Hai debiti oltre al mutuo (prestiti, carte, rate)?',
        opzioni: [
          { testo: 'Sì, diversi e pesanti', punteggio: 0 },
          { testo: 'Sì, qualcuno', punteggio: 1 },
          { testo: 'Solo piccoli importi', punteggio: 2 },
          { testo: 'No, nessuno', punteggio: 3 },
        ],
      },
    ],
  },
  {
    id: 'risultato',
    titolo: 'Il tuo profilo',
    sottotitolo: 'Ecco dove ti ho collocato, e perché.',
  },
];

// Estrae il punteggio di tolleranza dalle risposte (una sola domanda).
export function punteggioTolleranza(risposte) {
  return punteggioDomanda(TAPPE, 'tolleranza', 'tolleranza', risposte);
}

// Estrae i punteggi delle tre componenti di capacità dalle risposte.
export function punteggiCapacita(risposte) {
  return ['fondoEmergenza', 'stabilitaReddito', 'debiti'].map((id) =>
    punteggioDomanda(TAPPE, 'capacita', id, risposte));
}

function punteggioDomanda(tappe, tappaId, domandaId, risposte) {
  const tappa = tappe.find((t) => t.id === tappaId);
  const domanda = tappa?.domande?.find((d) => d.id === domandaId);
  const opzione = domanda?.opzioni?.[risposte?.[domandaId]];
  return opzione?.punteggio ?? 0;
}

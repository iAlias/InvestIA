// Enciclopedia: le voci del glossario, agganciate ai termini nel testo.
// Ogni voce ha un termine (la parola cliccabile) e una definizione in italiano
// semplice. L'indice completo è derivato da questo elenco.

export const GLOSSARIO = [
  {
    termine: 'ETF',
    definizione: 'Fondo negoziato in borsa che replica un indice: comprando una quota compri in un colpo solo tutte le aziende o obbligazioni di quell\'indice. Si compra e si vende come un\'azione.',
  },
  {
    termine: 'TER',
    definizione: 'Costo annuo totale del fondo, espresso in percentuale del capitale. Un TER dello 0,20% significa che ogni anno paghi 20 euro ogni 10.000 investiti. È già sottratto dal rendimento.',
  },
  {
    termine: 'ISIN',
    definizione: 'Codice internazionale di 12 caratteri che identifica in modo univoco ogni strumento finanziario. È il modo più affidabile per riconoscere un fondo senza ambiguità di nome.',
  },
  {
    termine: 'accumulazione',
    definizione: 'Politica dei proventi in cui i dividendi vengono reinvestiti automaticamente dentro il fondo, senza passare dal tuo conto. L\'imposta si paga solo quando vendi.',
  },
  {
    termine: 'distribuzione',
    definizione: 'Politica dei proventi in cui i dividendi vengono accreditati periodicamente sul tuo conto. Ogni dividendo è tassato nell\'anno in cui lo ricevi.',
  },
  {
    termine: 'replica fisica',
    definizione: 'Il fondo compra davvero i titoli dell\'indice. È il metodo più trasparente: possiedi indirettamente ciò che l\'indice contiene.',
  },
  {
    termine: 'replica sintetica',
    definizione: 'Il fondo usa contratti derivati con una controparte per replicare il rendimento dell\'indice, senza possederne tutti i titoli. Costa meno su alcuni mercati ma introduce il rischio della controparte.',
  },
  {
    termine: 'volatilità',
    definizione: 'Quanto il valore di un investimento oscilla nel tempo. Una volatilità alta significa salite e discese ampie: è la misura più comune del rischio.',
  },
  {
    termine: 'drawdown',
    definizione: 'La discesa dal punto più alto al punto più basso di un investimento, in percentuale. Un drawdown del 40% significa che il capitale è sceso del 40% prima di risalire.',
  },
  {
    termine: 'diversificazione',
    definizione: 'Distribuire il capitale su investimenti diversi fra loro. Quando uno scende, l\'altro può reggere: riduce il rischio senza rinunciare per forza al rendimento.',
  },
  {
    termine: 'PAC',
    definizione: 'Piano di accumulo del capitale: versare una somma fissa ogni mese, qualunque cosa faccia il mercato. Compra di più quando i prezzi sono bassi e di meno quando sono alti.',
  },
  {
    termine: 'interesse composto',
    definizione: 'Il rendimento che genera a sua volta rendimento. Se reinvesti i guadagni, crescono anche su sé stessi: più lungo è il tempo, più l\'effetto è forte.',
  },
  {
    termine: 'inflazione',
    definizione: 'L\'aumento generale dei prezzi. Se i prezzi salgono del 2% l\'anno, un euro fermo in un cassetto perde il 2% del suo potere d\'acquisto ogni anno.',
  },
  {
    termine: 'orizzonte temporale',
    definizione: 'Il tempo che pensi di lasciare investito il capitale prima di averne bisogno. È il fattore che più di ogni altro determina quanto rischio puoi sostenere.',
  },
  {
    termine: 'obbligazione',
    definizione: 'Un prestito che fai a uno Stato o a un\'azienda in cambio di un interesse e della restituzione del capitale a scadenza. In genere oscilla meno delle azioni.',
  },
  {
    termine: 'azione',
    definizione: 'Una quota di proprietà di un\'azienda. Se l\'azienda guadagna, la quota vale di più; se va male, può perdere valore. È la parte più redditizia ma anche più oscillante.',
  },
  {
    termine: 'rischio valuta',
    definizione: 'Il rischio legato al cambio quando investi in strumenti quotati in una valuta diversa dall\'euro. Se il dollaro scende rispetto all\'euro, il valore in euro scende anche se l\'investimento va bene.',
  },
  {
    termine: 'rischio emittente',
    definizione: 'Il rischio che chi ha emesso un titolo (uno Stato o un\'azienda) non riesca a rimborsare. È basso per gli Stati solidi, più alto per emittenti fragili.',
  },
  {
    termine: 'capital gain',
    definizione: 'Il guadagno ottenuto vendendo un titolo a un prezzo più alto di quello pagato. In Italia è tassato al 26% (12,5% per i titoli di Stato).',
  },
  {
    termine: 'bollo titoli',
    definizione: 'Imposta dello 0,2% annuo sul controvalore degli investimenti finanziari, dovuta indipendentemente dal rendimento. Si applica anche agli anni in perdita.',
  },
  {
    termine: 'spread denaro-lettera',
    definizione: 'La differenza fra il prezzo a cui puoi vendere (denaro) e quello a cui puoi comprare (lettera). Più è stretta, meno paghi a ogni operazione.',
  },
  {
    termine: 'UCITS',
    definizione: 'Standard europeo per i fondi comuni armonizzati. Garantisce regole comuni di trasparenza e diversificazione: quasi tutti gli ETF venduti in Europa sono UCITS.',
  },
];

// Cerca una voce per termine esatto (senza distinzione di maiuscole).
export function voceGlossario(termine) {
  const cercato = termine.trim().toLowerCase();
  return GLOSSARIO.find((voce) => voce.termine.toLowerCase() === cercato) ?? null;
}

// Parametri di lungo periodo per asset class, in euro, al lordo di costi e
// imposte. Rendimenti e volatilità sono nominali annui.
// Ogni voce cita la fonte da cui è stata ricavata.

export const ASSET_CLASS = {
  azionarioGlobale: {
    nome: 'Azioni mondiali (paesi sviluppati)',
    descrizione: 'Le maggiori aziende quotate di Stati Uniti, Europa e Giappone.',
    tipo: 'azionario',
    rendimentoAtteso: 0.07,
    volatilita: 0.15,
    fonte: 'MSCI World net total return, 1970-2024 — consultata il 2026-09-21',
  },
  azionarioEmergenti: {
    nome: 'Azioni dei mercati emergenti',
    descrizione: 'Le aziende quotate di Cina, India, Brasile e delle altre economie in via di sviluppo.',
    tipo: 'azionario',
    rendimentoAtteso: 0.075,
    volatilita: 0.22,
    fonte: 'MSCI Emerging Markets net total return, 1988-2024 — consultata il 2026-09-21',
  },
  obbligazionarioGovEur: {
    nome: 'Titoli di Stato area euro',
    descrizione: 'Obbligazioni emesse dagli Stati dell\'area euro, prevalentemente a media-lunga scadenza.',
    tipo: 'obbligazionario',
    rendimentoAtteso: 0.03,
    volatilita: 0.05,
    fonte: 'Indici Bloomberg/ICE obbligazioni governative area euro, 1970-2024 — consultata il 2026-09-21',
  },
  obbligazionarioGlobaleCoperto: {
    nome: 'Obbligazioni globali con copertura valutaria',
    descrizione: 'Obbligazioni di tutto il mondo con il rischio di cambio neutralizzato verso l\'euro.',
    tipo: 'obbligazionario',
    rendimentoAtteso: 0.03,
    volatilita: 0.04,
    fonte: 'Indici Bloomberg Global Aggregate (EUR hedged), 1999-2024 — consultata il 2026-09-21',
  },
  monetarioEur: {
    nome: 'Liquidità in euro',
    descrizione: 'Strumenti monetari a brevissima scadenza, vicini a un conto deposito.',
    tipo: 'monetario',
    rendimentoAtteso: 0.02,
    volatilita: 0.01,
    fonte: 'Tassi Euribor a 3 mesi, media 1999-2024 — consultata il 2026-09-21',
  },
  oro: {
    nome: 'Oro',
    descrizione: 'Il metallo prezioso, storicamente poco legato ad azioni e obbligazioni.',
    tipo: 'materiaPrima',
    rendimentoAtteso: 0.045,
    volatilita: 0.16,
    fonte: 'Prezzo dell\'oro in USD, World Gold Council 1971-2024 — consultata il 2026-09-21',
  },
  // Categoria per i portafogli multi-asset già pronti (es. Vanguard LifeStrategy).
  // Non è in CHIAVI_ASSET né nella matrice di correlazione: non è un'asset class
  // simulabile in Monte Carlo, ma una combinazione di altre. Serve al catalogo ETF
  // per classificare i prodotti che mescolano più asset class.
  multiAsset: {
    nome: 'Portafoglio multi-asset pronto',
    descrizione: 'Un fondo che combina azioni e obbligazioni in un unico prodotto già bilanciato.',
    tipo: 'multiAsset',
  },
};

export const CHIAVI_ASSET = [
  'azionarioGlobale',
  'azionarioEmergenti',
  'obbligazionarioGovEur',
  'obbligazionarioGlobaleCoperto',
  'monetarioEur',
  'oro',
];

// Correlazioni storiche fra asset class, nell'ordine di CHIAVI_ASSET.
// Fonti: UBS Global Investment Returns Yearbook 2025 e dataset Damodaran (NYU
// Stern), medie di lungo periodo — consultate il 2026-09-21.
export const MATRICE_CORRELAZIONE = [
  // azionarioGlobale, azionarioEmergenti, obbligazionarioGovEur, obbligazionarioGlobaleCoperto, monetarioEur, oro
  [1.00, 0.80, 0.10, 0.20, 0.00, 0.05],
  [0.80, 1.00, 0.05, 0.15, 0.00, 0.10],
  [0.10, 0.05, 1.00, 0.70, 0.20, 0.10],
  [0.20, 0.15, 0.70, 1.00, 0.15, 0.15],
  [0.00, 0.00, 0.20, 0.15, 1.00, 0.00],
  [0.05, 0.10, 0.10, 0.15, 0.00, 1.00],
];

// L'inflazione non è un'asset class ma serve al calcolo del potere d'acquisto.
export const INFLAZIONE = {
  nome: 'Inflazione italiana',
  rendimentoAtteso: 0.02,
  volatilita: 0.015,
  fonte: 'ISTAT, indice NIC — consultata il 2026-09-21',
};

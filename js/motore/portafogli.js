// Portafogli modello per profilo di rischio.
// Non sono raccomandazioni: sono esempi di come si combinano le asset class,
// pensati per essere confrontati fra loro.

import { ASSET_CLASS } from '../dati/asset-class.js';

export const PROFILI = [
  {
    chiave: 'prudente',
    nome: 'Prudente',
    descrizione: 'Preferisci la stabilità. Accetti un rendimento contenuto pur di vedere oscillazioni piccole.',
    orizzonteMinimoAnni: 2,
    perditaAnnualeTipica: 0.05, // quanto può scendere in un anno brutto
  },
  {
    chiave: 'equilibrato',
    nome: 'Equilibrato',
    descrizione: 'Cerchi un compromesso: una crescita apprezzabile accettando qualche anno storto.',
    orizzonteMinimoAnni: 5,
    perditaAnnualeTipica: 0.12,
  },
  {
    chiave: 'dinamico',
    nome: 'Dinamico',
    descrizione: 'Punti alla crescita e sai che per ottenerla dovrai attraversare periodi lunghi in perdita.',
    orizzonteMinimoAnni: 8,
    perditaAnnualeTipica: 0.22,
  },
  {
    chiave: 'aggressivo',
    nome: 'Aggressivo',
    descrizione: 'Massima crescita attesa. Devi poter guardare il capitale dimezzarsi senza vendere.',
    orizzonteMinimoAnni: 12,
    perditaAnnualeTipica: 0.35,
  },
];

export const PORTAFOGLI = {
  prudente: [
    {
      nome: 'Tutto in uno prudente',
      descrizione: 'Un unico strumento multi-asset che tiene dentro azioni e obbligazioni già bilanciate e le ribilancia da solo.',
      allocazione: { azionarioGlobale: 0.20, obbligazionarioGovEur: 0.55, monetarioEur: 0.25 },
      ter: 0.0025,
      numeroStrumenti: 1,
    },
    {
      nome: 'Due strumenti, massima semplicità',
      descrizione: 'Un ETF azionario mondiale e uno di titoli di Stato europei. Facile da capire e da ribilanciare a mano.',
      allocazione: { azionarioGlobale: 0.20, obbligazionarioGovEur: 0.80 },
      ter: 0.0018,
      numeroStrumenti: 2,
    },
    {
      nome: 'Con cuscinetto liquido',
      descrizione: 'Tiene una quota importante in strumenti monetari, pronta da usare senza dover vendere in perdita.',
      allocazione: { azionarioGlobale: 0.15, obbligazionarioGovEur: 0.45, monetarioEur: 0.40 },
      ter: 0.0015,
      numeroStrumenti: 3,
    },
  ],
  equilibrato: [
    {
      nome: 'Tutto in uno bilanciato',
      descrizione: 'Un solo strumento che divide il capitale fra azioni mondiali e obbligazioni, ribilanciandosi automaticamente.',
      allocazione: { azionarioGlobale: 0.40, obbligazionarioGovEur: 0.45, obbligazionarioGlobaleCoperto: 0.15 },
      ter: 0.0025,
      numeroStrumenti: 1,
    },
    {
      nome: 'Il classico 40/60',
      descrizione: 'Quaranta per cento in azioni mondiali, sessanta in titoli di Stato europei. Due strumenti, nessuna complicazione.',
      allocazione: { azionarioGlobale: 0.40, obbligazionarioGovEur: 0.60 },
      ter: 0.0020,
      numeroStrumenti: 2,
    },
    {
      nome: 'Bilanciato con oro',
      descrizione: 'Aggiunge una piccola quota di oro, che storicamente si muove in modo poco legato ad azioni e obbligazioni.',
      allocazione: { azionarioGlobale: 0.45, obbligazionarioGovEur: 0.40, oro: 0.05, monetarioEur: 0.10 },
      ter: 0.0028,
      numeroStrumenti: 4,
    },
  ],
  dinamico: [
    {
      nome: 'Tutto in uno dinamico',
      descrizione: 'Prevalenza azionaria con una parte obbligazionaria che attutisce i cali, in un unico strumento.',
      allocazione: { azionarioGlobale: 0.65, obbligazionarioGovEur: 0.25, obbligazionarioGlobaleCoperto: 0.10 },
      ter: 0.0025,
      numeroStrumenti: 1,
    },
    {
      nome: 'Il classico 70/30',
      descrizione: 'Settanta per cento in azioni mondiali, trenta in titoli di Stato. Il compromesso più diffuso per orizzonti lunghi.',
      allocazione: { azionarioGlobale: 0.70, obbligazionarioGovEur: 0.30 },
      ter: 0.0020,
      numeroStrumenti: 2,
    },
    {
      nome: 'Dinamico diversificato',
      descrizione: 'Aggiunge mercati emergenti e oro alla base azionaria, distribuendo il rischio su più fonti.',
      allocazione: { azionarioGlobale: 0.55, azionarioEmergenti: 0.10, obbligazionarioGlobaleCoperto: 0.25, oro: 0.10 },
      ter: 0.0030,
      numeroStrumenti: 4,
    },
  ],
  aggressivo: [
    {
      nome: 'Un solo ETF azionario mondiale',
      descrizione: 'Il portafoglio più semplice che esista: un unico strumento che compra le maggiori aziende dei paesi sviluppati.',
      allocazione: { azionarioGlobale: 1.00 },
      ter: 0.0020,
      numeroStrumenti: 1,
    },
    {
      nome: 'Il mondo intero',
      descrizione: 'Azioni dei paesi sviluppati più una quota di mercati emergenti, per coprire tutte le economie quotate.',
      allocazione: { azionarioGlobale: 0.88, azionarioEmergenti: 0.12 },
      ter: 0.0022,
      numeroStrumenti: 2,
    },
    {
      nome: 'Azionario con zavorra',
      descrizione: 'Quasi tutto azionario, con una piccola parte prudente che rende i cali un po meno violenti.',
      allocazione: { azionarioGlobale: 0.75, azionarioEmergenti: 0.10, obbligazionarioGovEur: 0.10, oro: 0.05 },
      ter: 0.0025,
      numeroStrumenti: 4,
    },
  ],
};

export function quotaAzionaria(allocazione) {
  let quota = 0;
  for (const [chiave, peso] of Object.entries(allocazione)) {
    if (ASSET_CLASS[chiave]?.tipo === 'azionario') quota += peso;
  }
  return quota;
}

export function terMedio(portafoglio) {
  return portafoglio.ter;
}

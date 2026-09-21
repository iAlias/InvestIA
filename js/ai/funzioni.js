// Le quattro funzioni dell'agente: tutor, audit, commento, confronto.
// Le metriche calcolabili (costo medio ponderato, peso per asset class,
// sovrapposizioni) sono calcolate qui in JavaScript e passate al modello come
// dati: il modello interpreta e spiega, non fa aritmetica.

import { PROMPT_SISTEMA, riassuntoContesto } from './contesto.js';
import { CATALOGO_ETF } from '../dati/etf.js';
import { ASSET_CLASS } from '../dati/asset-class.js';
import { formattaPercentuale } from '../ui/formato.js';

// Arricchisce le voci inserite dall'utente con i dati del catalogo (TER,
// asset class) quando l'ISIN è riconosciuto.
export function arricchisciPortafoglio(voci) {
  return voci.map((voce) => {
    const etf = voce.isin ? CATALOGO_ETF.find((e) => e.isin === voce.isin) : null;
    return {
      ...voce,
      etf,
      ter: voce.ter ?? etf?.ter ?? 0,
      assetClass: voce.assetClass ?? etf?.assetClass ?? null,
    };
  });
}

// Calcola le metriche oggettive del portafoglio, senza giudizi.
export function calcolaMetriche(voci) {
  const totale = voci.reduce((somma, v) => somma + (v.peso ?? 0), 0) || 1;

  const costMedioPonderato = voci.reduce(
    (somma, v) => somma + (v.ter ?? 0) * (v.peso ?? 0), 0) / totale;

  const pesiPerAssetClass = {};
  for (const voce of voci) {
    const chiave = voce.assetClass ?? 'nonClassificato';
    pesiPerAssetClass[chiave] = (pesiPerAssetClass[chiave] ?? 0) + (voce.peso ?? 0) / totale;
  }

  // Sovrapposizione: più strumenti sulla stessa asset class ampia sono in
  // parte ridondanti, perché comprano in buona misura le stesse cose.
  const perClasse = {};
  for (const voce of voci) {
    const chiave = voce.assetClass ?? 'nonClassificato';
    (perClasse[chiave] ??= []).push(voce.nome ?? voce.isin ?? 'strumento');
  }
  const sovrapposizioni = Object.entries(perClasse)
    .filter(([, nomi]) => nomi.length > 1)
    .map(([classe, nomi]) => ({ classe, strumenti: nomi }));

  return {
    numeroStrumenti: voci.length,
    costMedioPonderato,
    pesiPerAssetClass,
    sovrapposizioni,
  };
}

// Tutor in chat: risponde sul caso specifico usando il contesto.
export async function tutor({ provider, stato, cronologia = [], domanda, ...opzioni }) {
  const messaggi = [
    { role: 'system', content: `${PROMPT_SISTEMA}\n\n--- Dati dell'utente ---\n${riassuntoContesto(stato)}` },
    ...cronologia,
    { role: 'user', content: domanda },
  ];
  return provider.chat(messaggi, opzioni);
}

// Audit del portafoglio: metriche calcolate + interpretazione del modello.
export async function audit({ provider, voci, stato, ...opzioni }) {
  const arricchite = arricchisciPortafoglio(voci);
  const metriche = calcolaMetriche(arricchite);
  const messaggi = [
    { role: 'system', content: `${PROMPT_SISTEMA}\n\n--- Dati dell'utente ---\n${riassuntoContesto(stato)}` },
    { role: 'user', content: richiestaAudit(arricchite, metriche) },
  ];
  return provider.chat(messaggi, opzioni);
}

// Commento automatico dopo una simulazione.
export async function commento({ provider, stato, ...opzioni }) {
  const messaggi = [
    { role: 'system', content: `${PROMPT_SISTEMA}\n\n--- Dati dell'utente ---\n${riassuntoContesto(stato)}` },
    { role: 'user', content: 'Leggi in italiano semplice il risultato dell\'ultima simulazione: che cosa significa, che cosa può andare storto e che cosa conviene osservare. Non dare raccomandazioni operative.' },
  ];
  return provider.chat(messaggi, opzioni);
}

// Confronto tra strumenti selezionati dal catalogo.
export async function confronto({ provider, isin, stato, ...opzioni }) {
  const strumenti = isin
    .map((codice) => CATALOGO_ETF.find((e) => e.isin === codice))
    .filter(Boolean);

  const messaggi = [
    { role: 'system', content: `${PROMPT_SISTEMA}\n\n--- Dati dell'utente ---\n${riassuntoContesto(stato)}` },
    { role: 'user', content: richiestaConfronto(strumenti) },
  ];
  return provider.chat(messaggi, opzioni);
}

function richiestaAudit(voci, metriche) {
  const righe = voci.map((v) =>
    `- ${v.nome ?? v.isin}: peso ${formattaPercentuale(v.peso, 0)}, TER ${formattaPercentuale(v.ter, 2)}, asset class ${ASSET_CLASS[v.assetClass]?.nome ?? v.assetClass ?? 'non nota'}`);

  const pesi = Object.entries(metriche.pesiPerAssetClass)
    .map(([classe, peso]) => `${ASSET_CLASS[classe]?.nome ?? classe}: ${formattaPercentuale(peso, 0)}`)
    .join(', ');

  const sovrapposizioni = metriche.sovrapposizioni.length > 0
    ? metriche.sovrapposizioni.map((s) => `${ASSET_CLASS[s.classe]?.nome ?? s.classe} (${s.strumenti.join(', ')})`).join('; ')
    : 'nessuna rilevata';

  return `Analizza questo portafoglio e segnala i problemi ordinati per gravità: sovrapposizioni, costo complessivo, concentrazione, coerenza con il profilo dichiarato e presenza di strumenti ridondanti.

Dati calcolati (non ricalcolarli):
Costo medio ponderato: ${formattaPercentuale(metriche.costMedioPonderato, 2)}
Numero strumenti: ${metriche.numeroStrumenti}
Peso per asset class: ${pesi}
Sovrapposizioni: ${sovrapposizioni}

Strumenti:
${righe.join('\n')}`;
}

function richiestaConfronto(strumenti) {
  const righe = strumenti.map((e) =>
    `- ${e.nome} (${e.ticker}, ${e.isin}): TER ${formattaPercentuale(e.ter, 2)}, proventi a ${e.proventi}, replica ${e.replica}, valuta ${e.valuta}${e.coperturaValutaria ? ', copertura valutaria' : ''}, asset class ${ASSET_CLASS[e.assetClass]?.nome ?? e.assetClass}`);

  return `Confronta questi strumenti: che cosa comprano davvero, differenze di costo, di rischio e di trattamento fiscale, e in quali situazioni ha senso l'uno o l'altro. Non dire quale comprare.

${righe.join('\n')}`;
}

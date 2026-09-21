// Confronto fra ETF ad accumulazione e a distribuzione.
// Stessa identica strategia, stessa identica asset allocation: cambia solo
// quando si pagano le imposte. Su orizzonti lunghi la differenza è rilevante
// e nasce da un fatto semplice: l'imposta rinviata resta investita e rende.

import { simula, eseguiPercorsi, percentile } from './montecarlo.js';
import { aliquotaMedia, imposteSuPlusvalenza } from './fiscalita.js';

const DIVIDENDI_DEFAULT = 0.02;

export function confrontaProventi(parametri) {
  const { rendimentoDaDividendi = DIVIDENDI_DEFAULT, ...comuni } = parametri;
  const aliquota = aliquotaMedia(comuni.allocazione);

  // Ramo ad accumulazione: imposta solo alla vendita finale.
  const accumulazione = simula({ ...comuni, applicaImposte: true });

  // Ramo a distribuzione: ogni anno la quota distribuita viene tassata e solo
  // il netto rimane investito. Alla fine si tassa la sola plusvalenza residua,
  // cioè quella non già distribuita.
  const distribuzione = simulaDistribuzione(comuni, rendimentoDaDividendi, aliquota);

  const differenza = accumulazione.valoreFinale.p50 - distribuzione.valoreFinale;

  return {
    accumulazione: {
      valoreFinale: accumulazione.valoreFinale.p50,
      impostePagate: accumulazione.valoreFinaleLordo.p50 - accumulazione.valoreFinale.p50,
    },
    distribuzione: {
      valoreFinale: distribuzione.valoreFinale,
      impostePagate: distribuzione.impostePagate,
    },
    differenza,
    differenzaPercentuale: differenza / distribuzione.valoreFinale,
  };
}

// Riesegue il motore Monte Carlo con lo stesso seed del ramo ad accumulazione,
// così i due rami vedono gli stessi scenari di mercato. La sola differenza è
// la tassazione annuale dei proventi distribuiti.
function simulaDistribuzione(comuni, rendimentoDaDividendi, aliquota) {
  const { percorsiDati } = eseguiPercorsi(comuni, (valore, costoFiscale) => {
    // La quota di rendimento distribuita come dividendo viene tassata subito;
    // il netto resta investito, quindi ne aumenta il costo fiscale.
    const provento = valore * rendimentoDaDividendi;
    const imposta = provento * aliquota;
    return {
      valore: valore - imposta,
      costoFiscale: costoFiscale + (provento - imposta),
      imposta,
    };
  });

  const finali = percorsiDati.map((dati) => {
    // Alla vendita si tassa la plusvalenza residua, non quella già distribuita.
    const impostaFinale = imposteSuPlusvalenza(
      dati.valori[dati.valori.length - 1], dati.costoFiscale, aliquota);
    return {
      valoreFinale: dati.valori[dati.valori.length - 1] - impostaFinale,
      impostePagate: dati.impostePagate + impostaFinale,
    };
  });

  const valoriOrdinati = finali.map((f) => f.valoreFinale).sort((a, b) => a - b);
  const imposteOrdinati = finali.map((f) => f.impostePagate).sort((a, b) => a - b);

  return {
    valoreFinale: percentile(valoriOrdinati, 0.5),
    impostePagate: percentile(imposteOrdinati, 0.5),
  };
}

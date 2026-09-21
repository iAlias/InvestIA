// Simulazione Monte Carlo del valore di un portafoglio nel tempo.
// Non produce una previsione: produce una distribuzione di esiti possibili.

import { creaGeneratore, creaNormale } from './casuale.js';
import { creaCampionatore } from './cholesky.js';
import {
  ASSET_CLASS, CHIAVI_ASSET, MATRICE_CORRELAZIONE, INFLAZIONE,
} from '../dati/asset-class.js';
import {
  applicaTer, calcolaBollo, aliquotaMedia, imposteSuPlusvalenza,
} from './fiscalita.js';

const PERCORSI_DEFAULT = 10000;
const SEED_DEFAULT = 12345;

export function percentile(valoriOrdinati, frazione) {
  const indice = Math.min(
    valoriOrdinati.length - 1,
    Math.floor(frazione * valoriOrdinati.length),
  );
  return valoriOrdinati[indice];
}

export function simula(parametri) {
  const {
    capitaleIniziale, versamentoMensile = 0, anni, allocazione,
    terPortafoglio = 0, percorsi = PERCORSI_DEFAULT, seed = SEED_DEFAULT,
    applicaImposte = true, applicaBollo = true,
  } = parametri;

  verificaAllocazione(allocazione);

  const versamentoAnnuo = versamentoMensile * 12;
  const totaleVersato = capitaleIniziale + versamentoAnnuo * anni;
  const aliquota = aliquotaMedia(allocazione);

  const generatore = creaGeneratore(seed);
  const normale = creaNormale(generatore);
  const campiona = creaCampionatore(MATRICE_CORRELAZIONE, normale);

  // Parametri log-normali per ciascuna asset class, calcolati una volta sola.
  const parametriLog = CHIAVI_ASSET.map((chiave) =>
    parametriLogNormali(ASSET_CLASS[chiave].rendimentoAtteso, ASSET_CLASS[chiave].volatilita));
  const pesi = CHIAVI_ASSET.map((chiave) => allocazione[chiave] ?? 0);
  const inflazioneLog = parametriLogNormali(INFLAZIONE.rendimentoAtteso, INFLAZIONE.volatilita);

  // valoriPerAnno[anno] raccoglie il valore netto di ogni percorso in quell'anno.
  const valoriPerAnno = Array.from({ length: anni + 1 }, () => new Array(percorsi));
  const finaliLordi = new Array(percorsi);
  const finaliReali = new Array(percorsi);
  let percorsiInPerdita = 0;

  for (let p = 0; p < percorsi; p++) {
    let valore = capitaleIniziale;
    let valoreLordo = capitaleIniziale;
    let costoFiscale = capitaleIniziale;
    let indicePrezzi = 1;

    valoriPerAnno[0][p] = capitaleIniziale;

    for (let anno = 1; anno <= anni; anno++) {
      // I versamenti dell'anno entrano all'inizio del periodo.
      valore += versamentoAnnuo;
      valoreLordo += versamentoAnnuo;
      costoFiscale += versamentoAnnuo;

      const shock = campiona();
      let rendimento = 0;
      for (let i = 0; i < CHIAVI_ASSET.length; i++) {
        if (pesi[i] === 0) continue;
        rendimento += pesi[i] * rendimentoDaShock(parametriLog[i], shock[i]);
      }

      valore *= 1 + rendimento;
      valoreLordo *= 1 + rendimento;
      valore = applicaTer(valore, terPortafoglio);

      if (applicaBollo) {
        valore -= calcolaBollo(valore);
      }

      indicePrezzi *= 1 + rendimentoDaShock(inflazioneLog, normale());

      valoriPerAnno[anno][p] = valore;
    }

    let valoreNetto = valore;
    if (applicaImposte) {
      valoreNetto -= imposteSuPlusvalenza(valore, costoFiscale, aliquota);
      valoriPerAnno[anni][p] = valoreNetto;
    }

    finaliLordi[p] = valoreLordo;
    finaliReali[p] = valoreNetto / indicePrezzi;
    if (valoreNetto < totaleVersato) percorsiInPerdita++;
  }

  const percentili = { p10: [], p25: [], p50: [], p75: [], p90: [] };
  for (let anno = 0; anno <= anni; anno++) {
    const ordinati = valoriPerAnno[anno].slice().sort((a, b) => a - b);
    percentili.p10.push(percentile(ordinati, 0.10));
    percentili.p25.push(percentile(ordinati, 0.25));
    percentili.p50.push(percentile(ordinati, 0.50));
    percentili.p75.push(percentile(ordinati, 0.75));
    percentili.p90.push(percentile(ordinati, 0.90));
  }

  const lordiOrdinati = finaliLordi.slice().sort((a, b) => a - b);
  const realiOrdinati = finaliReali.slice().sort((a, b) => a - b);

  return {
    anni,
    percentili,
    totaleVersato,
    valoreFinale: {
      p10: percentili.p10[anni], p25: percentili.p25[anni], p50: percentili.p50[anni],
      p75: percentili.p75[anni], p90: percentili.p90[anni],
    },
    valoreFinaleLordo: {
      p10: percentile(lordiOrdinati, 0.10),
      p50: percentile(lordiOrdinati, 0.50),
      p90: percentile(lordiOrdinati, 0.90),
    },
    valoreFinaleReale: {
      p10: percentile(realiOrdinati, 0.10),
      p50: percentile(realiOrdinati, 0.50),
      p90: percentile(realiOrdinati, 0.90),
    },
    probabilitaPerdita: percorsiInPerdita / percorsi,
  };
}

function verificaAllocazione(allocazione) {
  const somma = Object.values(allocazione).reduce((a, b) => a + b, 0);
  if (Math.abs(somma - 1) > 1e-6) {
    throw new Error(`I pesi dell'allocazione devono sommare a 1, sommano a ${somma}.`);
  }
}

// Da rendimento atteso e volatilità in termini semplici ai parametri della
// log-normale sottostante, così che la distribuzione generata abbia
// effettivamente la media e la deviazione richieste.
function parametriLogNormali(rendimentoAtteso, volatilita) {
  const varianzaLog = Math.log(1 + (volatilita ** 2) / ((1 + rendimentoAtteso) ** 2));
  const mediaLog = Math.log(1 + rendimentoAtteso) - varianzaLog / 2;
  return { mediaLog, deviazioneLog: Math.sqrt(varianzaLog) };
}

function rendimentoDaShock({ mediaLog, deviazioneLog }, z) {
  return Math.exp(mediaLog + deviazioneLog * z) - 1;
}

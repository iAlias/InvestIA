// Rigioco di un portafoglio sui rendimenti realmente accaduti.
// Il Monte Carlo mostra cosa potrebbe succedere; il backtest mostra cosa è
// successo davvero, comprese le sequenze sfortunate che una media nasconde.

import {
  SERIE_STORICHE, ANNO_INIZIO, ANNO_FINE,
} from '../dati/serie-storiche.js';
import { applicaTer } from './fiscalita.js';

export function rigioca({
  allocazione, annoPartenza, anni, capitaleIniziale,
  versamentoMensile = 0, terPortafoglio = 0,
}) {
  if (annoPartenza < ANNO_INIZIO || annoPartenza + anni > ANNO_FINE) {
    throw new Error(
      `Finestra ${annoPartenza}-${annoPartenza + anni} fuori dai dati ` +
      `disponibili (${ANNO_INIZIO}-${ANNO_FINE}).`,
    );
  }

  const versamentoAnnuo = versamentoMensile * 12;
  const valori = [capitaleIniziale];
  let valore = capitaleIniziale;

  for (let scarto = 1; scarto <= anni; scarto++) {
    const anno = annoPartenza + scarto;
    valore += versamentoAnnuo;

    let rendimento = 0;
    for (const [chiave, peso] of Object.entries(allocazione)) {
      if (peso === 0) continue;
      const serie = SERIE_STORICHE[chiave];
      if (!serie) throw new Error(`Serie storica mancante per ${chiave}.`);
      rendimento += peso * serie[anno];
    }

    valore *= 1 + rendimento;
    valore = applicaTer(valore, terPortafoglio);
    valori.push(valore);
  }

  const totaleVersato = capitaleIniziale + versamentoAnnuo * anni;

  return {
    annoPartenza,
    annoFine: annoPartenza + anni,
    valori,
    valoreFinale: valore,
    totaleVersato,
    rendimentoAnnualizzato: (valore / totaleVersato) ** (1 / anni) - 1,
    maxDrawdown: calcolaMaxDrawdown(valori),
  };
}

export function calcolaMaxDrawdown(valori) {
  let picco = valori[0];
  let indicePicco = 0;
  let profondita = 0;
  let annoInizio = 0;
  let annoMinimo = 0;

  for (let i = 1; i < valori.length; i++) {
    if (valori[i] > picco) {
      picco = valori[i];
      indicePicco = i;
      continue;
    }
    const caduta = (picco - valori[i]) / picco;
    if (caduta > profondita) {
      profondita = caduta;
      annoInizio = indicePicco;
      annoMinimo = i;
    }
  }

  let anniRecupero = null;
  if (profondita > 0) {
    const livelloPicco = valori[annoInizio];
    for (let i = annoMinimo; i < valori.length; i++) {
      if (valori[i] >= livelloPicco) {
        anniRecupero = i - annoInizio;
        break;
      }
    }
  }

  return { profondita, annoInizio, annoMinimo, anniRecupero };
}

export function tutteLeFinestre(parametri) {
  const { anni } = parametri;
  const finestre = [];
  for (let anno = ANNO_INIZIO; anno + anni <= ANNO_FINE; anno++) {
    finestre.push(rigioca({ ...parametri, annoPartenza: anno }));
  }
  return finestre;
}

export function finestraPeggiore(parametri) {
  return tutteLeFinestre(parametri).reduce((peggiore, corrente) =>
    corrente.rendimentoAnnualizzato < peggiore.rendimentoAnnualizzato ? corrente : peggiore);
}

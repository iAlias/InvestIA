// Costi e imposte italiane sugli investimenti finanziari.
// Riferimenti: D.L. 66/2014 (aliquota 26%), art. 3 D.L. 66/2014 per il
// regime agevolato al 12,5% su titoli di Stato e paesi white list,
// art. 13 Tariffa allegata al DPR 642/1972 per l'imposta di bollo.

export const ALIQUOTA_ORDINARIA = 0.26;
export const ALIQUOTA_TITOLI_STATO = 0.125;
export const ALIQUOTA_BOLLO = 0.002;

// Asset class che godono dell'aliquota ridotta sui titoli di Stato.
const ASSET_AGEVOLATE = new Set(['obbligazionarioGovEur']);

export function applicaTer(valore, ter) {
  return valore * (1 - ter);
}

export function calcolaBollo(valoreFineAnno) {
  return valoreFineAnno * ALIQUOTA_BOLLO;
}

export function aliquotaMedia(allocazione) {
  let pesoTotale = 0;
  let somma = 0;
  for (const [chiave, peso] of Object.entries(allocazione)) {
    if (peso <= 0) continue;
    const aliquota = ASSET_AGEVOLATE.has(chiave)
      ? ALIQUOTA_TITOLI_STATO
      : ALIQUOTA_ORDINARIA;
    somma += aliquota * peso;
    pesoTotale += peso;
  }
  return pesoTotale === 0 ? ALIQUOTA_ORDINARIA : somma / pesoTotale;
}

// Le minusvalenze sugli ETF armonizzati sono redditi diversi e non
// compensano le plusvalenze, che sono redditi di capitale. In perdita
// l'imposta è zero e non nasce alcun credito.
export function imposteSuPlusvalenza(valore, costoFiscale, aliquota) {
  const plusvalenza = valore - costoFiscale;
  if (plusvalenza <= 0) return 0;
  return plusvalenza * aliquota;
}

export function commissione(importo, profiloBroker) {
  const grezza = profiloBroker.fissa + importo * profiloBroker.percentuale;
  if (grezza === 0) return 0;
  return Math.min(Math.max(grezza, profiloBroker.minimo), profiloBroker.massimo);
}

// Profili di costo ispirati a intermediari realmente operanti in Italia,
// mantenuti generici perché le condizioni cambiano nel tempo.
export const PROFILI_BROKER = [
  { nome: 'Senza commissioni', fissa: 0, percentuale: 0, minimo: 0, massimo: 0 },
  { nome: 'Commissione fissa bassa', fissa: 1, percentuale: 0, minimo: 1, massimo: 1 },
  { nome: 'Commissione fissa media', fissa: 5, percentuale: 0, minimo: 5, massimo: 5 },
  { nome: 'Percentuale con minimo e massimo', fissa: 0, percentuale: 0.0019, minimo: 2.95, massimo: 19 },
];

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simula, percentile } from '../js/motore/montecarlo.js';

const BASE = {
  capitaleIniziale: 10000,
  versamentoMensile: 0,
  anni: 10,
  allocazione: { azionarioGlobale: 1 },
  terPortafoglio: 0.002,
  percorsi: 2000,
  seed: 4242,
};

test('percentile restituisce il valore alla posizione richiesta', () => {
  const valori = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  assert.equal(percentile(valori, 0.5), 6);
  assert.equal(percentile(valori, 0), 1);
  assert.equal(percentile(valori, 1), 10);
});

test('lo stesso seed produce lo stesso risultato', () => {
  const a = simula(BASE);
  const b = simula(BASE);
  assert.deepEqual(a.valoreFinale, b.valoreFinale);
});

test('seed diversi producono risultati diversi', () => {
  const a = simula({ ...BASE, seed: 1 });
  const b = simula({ ...BASE, seed: 2 });
  assert.notEqual(a.valoreFinale.p50, b.valoreFinale.p50);
});

test('i percentili sono ordinati in ogni anno', () => {
  const r = simula(BASE);
  for (let anno = 0; anno <= BASE.anni; anno++) {
    assert.ok(r.percentili.p10[anno] <= r.percentili.p25[anno]);
    assert.ok(r.percentili.p25[anno] <= r.percentili.p50[anno]);
    assert.ok(r.percentili.p50[anno] <= r.percentili.p75[anno]);
    assert.ok(r.percentili.p75[anno] <= r.percentili.p90[anno]);
  }
});

test('l anno zero coincide con il capitale iniziale in ogni percentile', () => {
  const r = simula(BASE);
  assert.equal(r.percentili.p10[0], BASE.capitaleIniziale);
  assert.equal(r.percentili.p90[0], BASE.capitaleIniziale);
});

test('la mediana cresce in modo coerente col rendimento atteso', () => {
  const r = simula({ ...BASE, percorsi: 20000, applicaImposte: false, applicaBollo: false, terPortafoglio: 0 });
  // 10.000 al 7% annuo per 10 anni = circa 19.672 lordi.
  // La mediana di una log-normale sta sotto la media: accettiamo un ampio intervallo.
  assert.ok(r.valoreFinale.p50 > 14000, `mediana troppo bassa: ${r.valoreFinale.p50}`);
  assert.ok(r.valoreFinale.p50 < 24000, `mediana troppo alta: ${r.valoreFinale.p50}`);
});

test('il TER riduce il risultato finale', () => {
  const senza = simula({ ...BASE, terPortafoglio: 0 });
  const con = simula({ ...BASE, terPortafoglio: 0.005 });
  assert.ok(con.valoreFinale.p50 < senza.valoreFinale.p50);
});

test('le imposte riducono il risultato finale', () => {
  const lordo = simula({ ...BASE, applicaImposte: false, applicaBollo: false });
  const netto = simula({ ...BASE, applicaImposte: true, applicaBollo: true });
  assert.ok(netto.valoreFinale.p50 < lordo.valoreFinale.p50);
  assert.ok(netto.valoreFinaleLordo.p50 > netto.valoreFinale.p50);
});

test('i versamenti mensili aumentano il totale versato e il risultato', () => {
  const senza = simula(BASE);
  const con = simula({ ...BASE, versamentoMensile: 200 });
  assert.equal(senza.totaleVersato, 10000);
  assert.equal(con.totaleVersato, 10000 + 200 * 12 * 10);
  assert.ok(con.valoreFinale.p50 > senza.valoreFinale.p50);
});

test('un portafoglio obbligazionario e meno disperso di uno azionario', () => {
  const azioni = simula(BASE);
  const obbligazioni = simula({ ...BASE, allocazione: { obbligazionarioGovEur: 1 } });
  const dispersioneAzioni = azioni.valoreFinale.p90 - azioni.valoreFinale.p10;
  const dispersioneObbligazioni = obbligazioni.valoreFinale.p90 - obbligazioni.valoreFinale.p10;
  assert.ok(dispersioneObbligazioni < dispersioneAzioni);
});

test('il valore reale e inferiore al nominale quando c e inflazione', () => {
  const r = simula(BASE);
  assert.ok(r.valoreFinaleReale.p50 < r.valoreFinale.p50);
});

test('la probabilita di perdita e una frazione fra 0 e 1', () => {
  const r = simula(BASE);
  assert.ok(r.probabilitaPerdita >= 0 && r.probabilitaPerdita <= 1);
});

test('un portafoglio monetario ha probabilita di perdita molto bassa', () => {
  const r = simula({ ...BASE, allocazione: { monetarioEur: 1 } });
  assert.ok(r.probabilitaPerdita < 0.10, `probabilita ${r.probabilitaPerdita}`);
});

test('un allocazione con pesi che non sommano a 1 viene rifiutata', () => {
  assert.throws(() => simula({ ...BASE, allocazione: { azionarioGlobale: 0.5 } }), /somma/i);
});

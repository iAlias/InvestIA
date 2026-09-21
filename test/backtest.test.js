import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  rigioca, finestraPeggiore, tutteLeFinestre, calcolaMaxDrawdown,
} from '../js/motore/backtest.js';

const BASE = {
  allocazione: { azionarioGlobale: 1 },
  capitaleIniziale: 10000,
  versamentoMensile: 0,
  terPortafoglio: 0,
};

test('calcolaMaxDrawdown trova la discesa piu profonda', () => {
  const r = calcolaMaxDrawdown([100, 120, 60, 80, 130]);
  // massimo 120, minimo successivo 60 -> discesa del 50%
  assert.ok(Math.abs(r.profondita - 0.5) < 1e-9);
  assert.equal(r.annoInizio, 1);
  assert.equal(r.annoMinimo, 2);
});

test('calcolaMaxDrawdown conta gli anni fino al recupero', () => {
  const r = calcolaMaxDrawdown([100, 120, 60, 80, 130]);
  // dal picco all indice 1 al superamento all indice 4 -> 3 anni
  assert.equal(r.anniRecupero, 3);
});

test('calcolaMaxDrawdown segnala il mancato recupero', () => {
  const r = calcolaMaxDrawdown([100, 120, 60, 70, 80]);
  assert.equal(r.anniRecupero, null);
});

test('una serie sempre crescente non ha drawdown', () => {
  const r = calcolaMaxDrawdown([100, 110, 120, 130]);
  assert.equal(r.profondita, 0);
});

test('rigioca restituisce un valore per ogni anno piu l anno zero', () => {
  const r = rigioca({ ...BASE, annoPartenza: 2000, anni: 10 });
  assert.equal(r.valori.length, 11);
  assert.equal(r.valori[0], 10000);
  assert.equal(r.annoPartenza, 2000);
  assert.equal(r.annoFine, 2010);
});

test('chi ha investito nel 2000 ha subito una lunga discesa', () => {
  const r = rigioca({ ...BASE, annoPartenza: 2000, anni: 15 });
  assert.ok(r.maxDrawdown.profondita > 0.35,
    `drawdown atteso oltre il 35%, ottenuto ${r.maxDrawdown.profondita}`);
});

test('il rendimento annualizzato e coerente col valore finale', () => {
  const r = rigioca({ ...BASE, annoPartenza: 1990, anni: 20 });
  const atteso = (r.valoreFinale / r.totaleVersato) ** (1 / 20) - 1;
  assert.ok(Math.abs(r.rendimentoAnnualizzato - atteso) < 1e-9);
});

test('il TER riduce il valore finale del backtest', () => {
  const senza = rigioca({ ...BASE, annoPartenza: 1990, anni: 20, terPortafoglio: 0 });
  const con = rigioca({ ...BASE, annoPartenza: 1990, anni: 20, terPortafoglio: 0.005 });
  assert.ok(con.valoreFinale < senza.valoreFinale);
});

test('tutteLeFinestre copre ogni partenza possibile', () => {
  const finestre = tutteLeFinestre({ ...BASE, anni: 10 });
  assert.ok(finestre.length > 30);
  for (const f of finestre) {
    assert.equal(f.valori.length, 11);
  }
});

test('finestraPeggiore ha il rendimento piu basso fra tutte', () => {
  const peggiore = finestraPeggiore({ ...BASE, anni: 10 });
  const tutte = tutteLeFinestre({ ...BASE, anni: 10 });
  for (const f of tutte) {
    assert.ok(peggiore.rendimentoAnnualizzato <= f.rendimentoAnnualizzato + 1e-12);
  }
});

test('i versamenti periodici aumentano il totale versato', () => {
  const r = rigioca({ ...BASE, annoPartenza: 2005, anni: 10, versamentoMensile: 100 });
  assert.equal(r.totaleVersato, 10000 + 100 * 12 * 10);
});

test('una finestra che esce dai dati disponibili viene rifiutata', () => {
  assert.throws(() => rigioca({ ...BASE, annoPartenza: 1960, anni: 10 }), /disponibil/i);
});

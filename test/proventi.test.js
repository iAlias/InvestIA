import { test } from 'node:test';
import assert from 'node:assert/strict';
import { confrontaProventi } from '../js/motore/proventi.js';

const BASE = {
  capitaleIniziale: 10000,
  versamentoMensile: 0,
  anni: 25,
  allocazione: { azionarioGlobale: 1 },
  terPortafoglio: 0.002,
  percorsi: 2000,
  seed: 777,
  rendimentoDaDividendi: 0.02,
};

test('su orizzonte lungo l accumulazione batte la distribuzione', () => {
  const r = confrontaProventi(BASE);
  assert.ok(r.accumulazione.valoreFinale > r.distribuzione.valoreFinale,
    'il rinvio dell imposta deve produrre un vantaggio');
  assert.ok(r.differenza > 0);
});

test('la differenza percentuale e coerente con i due valori', () => {
  const r = confrontaProventi(BASE);
  const attesa = r.differenza / r.distribuzione.valoreFinale;
  assert.ok(Math.abs(r.differenzaPercentuale - attesa) < 1e-9);
});

test('la distribuzione paga imposte ogni anno, l accumulazione solo alla fine', () => {
  const r = confrontaProventi(BASE);
  assert.ok(r.distribuzione.impostePagate > 0);
  assert.ok(r.accumulazione.impostePagate > 0);
});

test('senza dividendi le due politiche coincidono quasi del tutto', () => {
  const r = confrontaProventi({ ...BASE, rendimentoDaDividendi: 0 });
  const scarto = Math.abs(r.accumulazione.valoreFinale - r.distribuzione.valoreFinale);
  assert.ok(scarto / r.accumulazione.valoreFinale < 0.01,
    `scarto troppo ampio senza dividendi: ${scarto}`);
});

test('il vantaggio cresce con l orizzonte temporale', () => {
  const breve = confrontaProventi({ ...BASE, anni: 5 });
  const lungo = confrontaProventi({ ...BASE, anni: 30 });
  assert.ok(lungo.differenzaPercentuale > breve.differenzaPercentuale,
    'su 30 anni il vantaggio deve superare quello su 5 anni');
});

test('lo stesso seed produce lo stesso confronto', () => {
  assert.deepEqual(confrontaProventi(BASE), confrontaProventi(BASE));
});

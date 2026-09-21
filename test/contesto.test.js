import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PROMPT_SISTEMA, riassuntoContesto, componiMessaggi,
} from '../js/ai/contesto.js';

const STATO = {
  profilo: 'equilibrato',
  rispostePercorso: { importoFermo: 10000, anniFermo: 4 },
  portafoglio: { nome: 'Il classico 40/60', allocazione: { azionarioGlobale: 0.4, obbligazionarioGovEur: 0.6 }, ter: 0.002 },
  simulazione: {
    capitaleIniziale: 10000,
    versamentoMensile: 200,
    anni: 20,
    risultato: {
      anni: 20,
      totaleVersato: 58000,
      valoreFinale: { p10: 40000, p50: 90000, p90: 180000 },
      valoreFinaleReale: { p10: 25000, p50: 60000, p90: 120000 },
      probabilitaPerdita: 0.08,
    },
  },
  ai: { provider: 'openai', modello: 'gpt-4o-mini', chiave: 'sk-segreto-123', endpoint: '' },
};

test('il prompt di sistema vieta raccomandazioni e previsioni', () => {
  assert.match(PROMPT_SISTEMA, /non devi mai/i);
  assert.match(PROMPT_SISTEMA, /raccomandazioni di acquisto/i);
  assert.match(PROMPT_SISTEMA, /previsioni di prezzo/i);
  assert.match(PROMPT_SISTEMA, /consulenza fiscale/i);
});

test('il riassunto include profilo, portafoglio e simulazione', () => {
  const testo = riassuntoContesto(STATO);
  assert.match(testo, /Profilo di rischio: Equilibrato/);
  assert.match(testo, /Il classico 40\/60/);
  assert.match(testo, /90\.000/);
  assert.match(testo, /20 anni/);
});

test('il contesto non contiene mai la chiave API', () => {
  const testo = riassuntoContesto(STATO);
  assert.ok(!testo.includes('sk-segreto-123'), 'la chiave è finita nel contesto');
  const messaggi = componiMessaggi({ stato: STATO, cronologia: [{ role: 'user', content: 'ciao' }] });
  const serializzato = JSON.stringify(messaggi);
  assert.ok(!serializzato.includes('sk-segreto-123'), 'la chiave è finita nei messaggi');
});

test('componiMessaggi antepone il sistema e conserva la cronologia', () => {
  const messaggi = componiMessaggi({
    stato: STATO,
    cronologia: [
      { role: 'user', content: 'domanda' },
      { role: 'assistant', content: 'risposta' },
    ],
  });
  assert.equal(messaggi[0].role, 'system');
  assert.equal(messaggi[1].content, 'domanda');
  assert.equal(messaggi[2].content, 'risposta');
  assert.match(messaggi[0].content, /Dati dell'utente/);
});

test('uno stato vuoto produce comunque un contesto utile', () => {
  const testo = riassuntoContesto({});
  assert.match(testo, /non ha ancora completato/i);
});

test('funziona anche con stato nullo', () => {
  assert.doesNotThrow(() => riassuntoContesto(null));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  arricchisciPortafoglio, calcolaMetriche, tutor, audit, commento, confronto,
} from '../js/ai/funzioni.js';

// Provider finto: registra i messaggi ricevuti e restituisce una risposta fissa.
function providerFinto(risposta = 'ok') {
  const chiamate = [];
  return {
    chiamate,
    async chat(messaggi, opzioni) {
      chiamate.push({ messaggi, opzioni });
      return risposta;
    },
  };
}

const STATO = {
  profilo: 'equilibrato',
  portafoglio: { nome: 'Test', allocazione: { azionarioGlobale: 0.5, obbligazionarioGovEur: 0.5 } },
  simulazione: null,
};

test('arricchisciPortafoglio recupera TER e asset class dal catalogo', () => {
  const [voce] = arricchisciPortafoglio([{ isin: 'IE00B4L5Y983', nome: 'World', peso: 1 }]);
  assert.equal(voce.assetClass, 'azionarioGlobale');
  assert.ok(voce.ter > 0);
  assert.ok(voce.etf);
});

test('calcolaMetriche calcola il costo medio ponderato', () => {
  const metriche = calcolaMetriche([
    { peso: 0.5, ter: 0.002, assetClass: 'azionarioGlobale', nome: 'A' },
    { peso: 0.5, ter: 0.004, assetClass: 'obbligazionarioGovEur', nome: 'B' },
  ]);
  assert.ok(Math.abs(metriche.costMedioPonderato - 0.003) < 1e-12);
});

test('calcolaMetriche calcola il peso per asset class', () => {
  const metriche = calcolaMetriche([
    { peso: 0.6, ter: 0.002, assetClass: 'azionarioGlobale', nome: 'A' },
    { peso: 0.4, ter: 0.002, assetClass: 'obbligazionarioGovEur', nome: 'B' },
  ]);
  assert.ok(Math.abs(metriche.pesiPerAssetClass.azionarioGlobale - 0.6) < 1e-12);
  assert.ok(Math.abs(metriche.pesiPerAssetClass.obbligazionarioGovEur - 0.4) < 1e-12);
});

test('calcolaMetriche rileva le sovrapposizioni sulla stessa asset class', () => {
  const metriche = calcolaMetriche([
    { peso: 0.5, ter: 0.002, assetClass: 'azionarioGlobale', nome: 'World A' },
    { peso: 0.5, ter: 0.002, assetClass: 'azionarioGlobale', nome: 'World B' },
  ]);
  assert.equal(metriche.sovrapposizioni.length, 1);
  assert.equal(metriche.sovrapposizioni[0].classe, 'azionarioGlobale');
  assert.equal(metriche.sovrapposizioni[0].strumenti.length, 2);
});

test('il tutor invia contesto e domanda e restituisce la risposta', async () => {
  const provider = providerFinto('risposta del tutor');
  const risultato = await tutor({ provider, stato: STATO, domanda: 'Cos\'è il TER?' });
  assert.equal(risultato, 'risposta del tutor');
  const { messaggi } = provider.chiamate[0];
  assert.equal(messaggi[0].role, 'system');
  assert.match(messaggi[0].content, /Profilo di rischio/);
  assert.equal(messaggi.at(-1).content, 'Cos\'è il TER?');
});

test('l audit passa le metriche calcolate al modello', async () => {
  const provider = providerFinto();
  await audit({
    provider,
    stato: STATO,
    voci: [
      { isin: 'IE00B4L5Y983', peso: 0.5 },
      { isin: 'IE00BFY0GT14', peso: 0.5 },
    ],
  });
  const richiesta = provider.chiamate[0].messaggi.at(-1).content;
  assert.match(richiesta, /Costo medio ponderato/);
  assert.match(richiesta, /Sovrapposizioni/);
  assert.match(richiesta, /non ricalcolarli/i);
});

test('il commento chiede una lettura non operativa', async () => {
  const provider = providerFinto();
  await commento({ provider, stato: STATO });
  const richiesta = provider.chiamate[0].messaggi.at(-1).content;
  assert.match(richiesta, /italiano semplice/i);
  assert.match(richiesta, /non dare raccomandazioni/i);
});

test('il confronto risolve gli ISIN nel catalogo', async () => {
  const provider = providerFinto();
  await confronto({ provider, isin: ['IE00B4L5Y983', 'IE00BFY0GT14'], stato: STATO });
  const richiesta = provider.chiamate[0].messaggi.at(-1).content;
  assert.match(richiesta, /iShares Core MSCI World/);
  assert.match(richiesta, /SPDR MSCI World/);
  assert.match(richiesta, /Non dire quale comprare/i);
});

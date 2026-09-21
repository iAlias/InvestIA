import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGO_ETF, cercaEtf, etfPerAssetClass, validaIsin } from '../js/dati/etf.js';
import { ASSET_CLASS } from '../js/dati/asset-class.js';

test('validaIsin accetta un ISIN corretto', () => {
  // La cifra di controllo segue l'algoritmo di Luhn sulle lettere convertite in numeri.
  assert.equal(validaIsin('IE00B4L5Y983'), true);
  assert.equal(validaIsin('US0378331005'), true);
});

test('validaIsin rifiuta ISIN malformati o con checksum errato', () => {
  assert.equal(validaIsin('IE00B4L5Y984'), false); // checksum sbagliato
  assert.equal(validaIsin('IE00B4L5Y98'), false);  // troppo corto
  assert.equal(validaIsin('1E00B4L5Y983'), false); // non inizia con due lettere
  assert.equal(validaIsin(''), false);
});

test('il catalogo ha una dimensione adeguata', () => {
  assert.ok(CATALOGO_ETF.length >= 20, `solo ${CATALOGO_ETF.length} prodotti`);
});

test('ogni ISIN del catalogo e valido e unico', () => {
  const visti = new Set();
  for (const etf of CATALOGO_ETF) {
    assert.ok(validaIsin(etf.isin), `ISIN non valido: ${etf.isin} (${etf.nome})`);
    assert.ok(!visti.has(etf.isin), `ISIN duplicato: ${etf.isin}`);
    visti.add(etf.isin);
  }
});

test('ogni ETF ha i campi richiesti con valori ammessi', () => {
  for (const etf of CATALOGO_ETF) {
    assert.ok(etf.nome.length > 5, `nome troppo breve: ${etf.nome}`);
    assert.ok(etf.emittente.length > 1);
    assert.ok(ASSET_CLASS[etf.assetClass], `asset class sconosciuta in ${etf.nome}: ${etf.assetClass}`);
    assert.ok(etf.ter >= 0 && etf.ter < 0.015, `TER implausibile per ${etf.nome}: ${etf.ter}`);
    assert.ok(['accumulazione', 'distribuzione'].includes(etf.proventi), `proventi non validi in ${etf.nome}`);
    assert.ok(['fisica', 'campionamento', 'sintetica'].includes(etf.replica), `replica non valida in ${etf.nome}`);
    assert.equal(typeof etf.coperturaValutaria, 'boolean');
    assert.ok(etf.patrimonioMilioni > 0);
    assert.match(etf.dataVerifica, /^\d{4}-\d{2}-\d{2}$/, `data di verifica mancante in ${etf.nome}`);
  }
});

test('tutte le asset class principali hanno almeno un prodotto', () => {
  for (const chiave of ['azionarioGlobale', 'obbligazionarioGovEur', 'monetarioEur', 'oro']) {
    assert.ok(etfPerAssetClass(chiave).length >= 1, `nessun prodotto per ${chiave}`);
  }
});

test('esistono sia prodotti ad accumulazione sia a distribuzione', () => {
  assert.ok(CATALOGO_ETF.some((e) => e.proventi === 'accumulazione'));
  assert.ok(CATALOGO_ETF.some((e) => e.proventi === 'distribuzione'));
});

test('cercaEtf trova per nome, ticker e ISIN, ignorando maiuscole', () => {
  const primo = CATALOGO_ETF[0];
  assert.ok(cercaEtf(primo.isin.toLowerCase()).some((e) => e.isin === primo.isin));
  assert.ok(cercaEtf(primo.ticker.toLowerCase()).some((e) => e.isin === primo.isin));
  const parola = primo.nome.split(' ')[0].toLowerCase();
  assert.ok(cercaEtf(parola).some((e) => e.isin === primo.isin));
});

test('cercaEtf con stringa vuota restituisce tutto il catalogo', () => {
  assert.equal(cercaEtf('').length, CATALOGO_ETF.length);
});

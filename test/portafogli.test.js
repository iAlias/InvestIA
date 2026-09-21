import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFILI, PORTAFOGLI, quotaAzionaria, terMedio } from '../js/motore/portafogli.js';
import { ASSET_CLASS } from '../js/dati/asset-class.js';

test('i profili vanno dal piu prudente al piu aggressivo', () => {
  assert.ok(PROFILI.length >= 4);
  for (let i = 1; i < PROFILI.length; i++) {
    assert.ok(PROFILI[i].orizzonteMinimoAnni >= PROFILI[i - 1].orizzonteMinimoAnni,
      'l orizzonte minimo non e crescente');
  }
});

test('ogni profilo ha almeno tre portafogli', () => {
  for (const profilo of PROFILI) {
    const lista = PORTAFOGLI[profilo.chiave];
    assert.ok(Array.isArray(lista), `mancano i portafogli per ${profilo.chiave}`);
    assert.ok(lista.length >= 3, `solo ${lista?.length} portafogli per ${profilo.chiave}`);
  }
});

test('ogni allocazione somma a 1 e usa asset class esistenti', () => {
  for (const lista of Object.values(PORTAFOGLI)) {
    for (const portafoglio of lista) {
      const somma = Object.values(portafoglio.allocazione).reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(somma - 1) < 1e-9,
        `${portafoglio.nome} somma a ${somma}`);
      for (const chiave of Object.keys(portafoglio.allocazione)) {
        assert.ok(ASSET_CLASS[chiave], `asset class sconosciuta: ${chiave}`);
      }
    }
  }
});

test('ogni portafoglio dichiara nome, descrizione, TER e numero di strumenti', () => {
  for (const lista of Object.values(PORTAFOGLI)) {
    for (const p of lista) {
      assert.ok(p.nome.length > 0);
      assert.ok(p.descrizione.length > 20, `descrizione troppo breve per ${p.nome}`);
      assert.ok(p.ter > 0 && p.ter < 0.01, `TER implausibile per ${p.nome}: ${p.ter}`);
      assert.ok(p.numeroStrumenti >= 1 && p.numeroStrumenti <= 6);
    }
  }
});

test('la quota azionaria cresce col profilo di rischio', () => {
  const quoteMedie = PROFILI.map((profilo) => {
    const lista = PORTAFOGLI[profilo.chiave];
    const somma = lista.reduce((acc, p) => acc + quotaAzionaria(p.allocazione), 0);
    return somma / lista.length;
  });
  for (let i = 1; i < quoteMedie.length; i++) {
    assert.ok(quoteMedie[i] > quoteMedie[i - 1],
      `il profilo ${PROFILI[i].chiave} non e piu azionario del precedente`);
  }
});

test('quotaAzionaria somma solo le asset class azionarie', () => {
  assert.equal(quotaAzionaria({ azionarioGlobale: 0.6, obbligazionarioGovEur: 0.4 }), 0.6);
  assert.ok(Math.abs(quotaAzionaria({ azionarioGlobale: 0.5, azionarioEmergenti: 0.1, monetarioEur: 0.4 }) - 0.6) < 1e-9);
});

test('il profilo piu prudente non supera il 30% di azioni', () => {
  for (const p of PORTAFOGLI[PROFILI[0].chiave]) {
    assert.ok(quotaAzionaria(p.allocazione) <= 0.30, `${p.nome} troppo azionario per un prudente`);
  }
});

test('terMedio restituisce il TER dichiarato dal portafoglio', () => {
  const esempio = PORTAFOGLI[PROFILI[0].chiave][0];
  assert.equal(terMedio(esempio), esempio.ter);
});

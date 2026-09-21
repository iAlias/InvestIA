import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ASSET_CLASS, CHIAVI_ASSET, MATRICE_CORRELAZIONE } from '../js/dati/asset-class.js';

const TIPI_AMMESSI = ['azionario', 'obbligazionario', 'monetario', 'materiaPrima'];

test('ogni asset class ha i campi richiesti e valori plausibili', () => {
  for (const chiave of CHIAVI_ASSET) {
    const voce = ASSET_CLASS[chiave];
    assert.ok(voce, `manca la voce ${chiave}`);
    assert.equal(typeof voce.nome, 'string');
    assert.ok(voce.nome.length > 0);
    assert.ok(TIPI_AMMESSI.includes(voce.tipo), `tipo non valido per ${chiave}`);
    assert.ok(voce.rendimentoAtteso > -0.05 && voce.rendimentoAtteso < 0.20,
      `rendimento implausibile per ${chiave}: ${voce.rendimentoAtteso}`);
    assert.ok(voce.volatilita > 0 && voce.volatilita < 0.50,
      `volatilita implausibile per ${chiave}: ${voce.volatilita}`);
    assert.ok(typeof voce.fonte === 'string' && voce.fonte.length > 0,
      `manca la fonte per ${chiave}`);
  }
});

test('un rischio maggiore corrisponde a un rendimento atteso maggiore', () => {
  assert.ok(ASSET_CLASS.azionarioGlobale.rendimentoAtteso > ASSET_CLASS.obbligazionarioGovEur.rendimentoAtteso);
  assert.ok(ASSET_CLASS.azionarioGlobale.volatilita > ASSET_CLASS.obbligazionarioGovEur.volatilita);
  assert.ok(ASSET_CLASS.obbligazionarioGovEur.volatilita > ASSET_CLASS.monetarioEur.volatilita);
});

test('la matrice di correlazione e quadrata e coerente con le chiavi', () => {
  assert.equal(MATRICE_CORRELAZIONE.length, CHIAVI_ASSET.length);
  for (const riga of MATRICE_CORRELAZIONE) {
    assert.equal(riga.length, CHIAVI_ASSET.length);
  }
});

test('la matrice di correlazione e simmetrica con diagonale unitaria', () => {
  const n = CHIAVI_ASSET.length;
  for (let i = 0; i < n; i++) {
    assert.equal(MATRICE_CORRELAZIONE[i][i], 1);
    for (let j = 0; j < n; j++) {
      assert.equal(MATRICE_CORRELAZIONE[i][j], MATRICE_CORRELAZIONE[j][i],
        `asimmetria fra ${CHIAVI_ASSET[i]} e ${CHIAVI_ASSET[j]}`);
      assert.ok(MATRICE_CORRELAZIONE[i][j] >= -1 && MATRICE_CORRELAZIONE[i][j] <= 1);
    }
  }
});

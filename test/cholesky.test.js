import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cholesky, creaCampionatore } from '../js/motore/cholesky.js';
import { creaGeneratore, creaNormale } from '../js/motore/casuale.js';

test('la matrice identita si decompone in se stessa', () => {
  const L = cholesky([[1, 0], [0, 1]]);
  assert.deepEqual(L, [[1, 0], [0, 1]]);
});

test('L moltiplicata per la sua trasposta ricostruisce la matrice', () => {
  const originale = [
    [1, 0.5, 0.2],
    [0.5, 1, 0.3],
    [0.2, 0.3, 1],
  ];
  const L = cholesky(originale);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let somma = 0;
      for (let k = 0; k < 3; k++) somma += L[i][k] * L[j][k];
      assert.ok(Math.abs(somma - originale[i][j]) < 1e-10,
        `ricostruzione errata in [${i}][${j}]: ${somma} invece di ${originale[i][j]}`);
    }
  }
});

test('una matrice non definita positiva viene rifiutata', () => {
  assert.throws(() => cholesky([[1, 2], [2, 1]]), /definita positiva/i);
});

test('i campioni generati hanno la correlazione richiesta', () => {
  const correlazioneRichiesta = 0.7;
  const campiona = creaCampionatore(
    [[1, correlazioneRichiesta], [correlazioneRichiesta, 1]],
    creaNormale(creaGeneratore(123)),
  );
  const n = 100000;
  let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    const [x, y] = campiona();
    sx += x; sy += y; sxy += x * y; sxx += x * x; syy += y * y;
  }
  const covarianza = sxy / n - (sx / n) * (sy / n);
  const sdX = Math.sqrt(sxx / n - (sx / n) ** 2);
  const sdY = Math.sqrt(syy / n - (sy / n) ** 2);
  const correlazioneOttenuta = covarianza / (sdX * sdY);
  assert.ok(Math.abs(correlazioneOttenuta - correlazioneRichiesta) < 0.02,
    `correlazione ottenuta ${correlazioneOttenuta}`);
});

test('il campionatore restituisce un vettore lungo quanto la matrice', () => {
  const campiona = creaCampionatore(
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    creaNormale(creaGeneratore(5)),
  );
  assert.equal(campiona().length, 3);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creaGeneratore, creaNormale } from '../js/motore/casuale.js';

test('lo stesso seed produce la stessa sequenza', () => {
  const a = creaGeneratore(42);
  const b = creaGeneratore(42);
  for (let i = 0; i < 100; i++) {
    assert.equal(a(), b());
  }
});

test('seed diversi producono sequenze diverse', () => {
  const a = creaGeneratore(1);
  const b = creaGeneratore(2);
  assert.notEqual(a(), b());
});

test('i valori uniformi stanno in [0,1)', () => {
  const rnd = creaGeneratore(7);
  for (let i = 0; i < 10000; i++) {
    const v = rnd();
    assert.ok(v >= 0 && v < 1, `valore fuori intervallo: ${v}`);
  }
});

test('la media dei valori uniformi tende a 0,5', () => {
  const rnd = creaGeneratore(99);
  let somma = 0;
  const n = 100000;
  for (let i = 0; i < n; i++) somma += rnd();
  assert.ok(Math.abs(somma / n - 0.5) < 0.01);
});

test('la normale standard ha media circa 0 e deviazione circa 1', () => {
  const normale = creaNormale(creaGeneratore(2024));
  const n = 200000;
  let somma = 0;
  let sommaQuadrati = 0;
  for (let i = 0; i < n; i++) {
    const z = normale();
    somma += z;
    sommaQuadrati += z * z;
  }
  const media = somma / n;
  const varianza = sommaQuadrati / n - media * media;
  assert.ok(Math.abs(media) < 0.02, `media = ${media}`);
  assert.ok(Math.abs(Math.sqrt(varianza) - 1) < 0.02, `sd = ${Math.sqrt(varianza)}`);
});

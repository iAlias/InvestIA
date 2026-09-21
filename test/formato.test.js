import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formattaEuro, formattaPercentuale, formattaCompatto } from '../js/ui/formato.js';

test('formattaEuro usa le convenzioni italiane e nessun decimale di default', () => {
  assert.equal(formattaEuro(1234567), '1.234.567 €');
  assert.equal(formattaEuro(0), '0 €');
});

test('formattaEuro mostra i decimali quando richiesti', () => {
  assert.equal(formattaEuro(1234.5, 2), '1.234,50 €');
});

test('formattaEuro gestisce i valori negativi', () => {
  assert.equal(formattaEuro(-2500), '-2.500 €');
});

test('formattaPercentuale converte la frazione in percentuale', () => {
  assert.equal(formattaPercentuale(0.07), '7,0%');
  assert.equal(formattaPercentuale(0.0022, 2), '0,22%');
});

test('formattaPercentuale gestisce percentuali superiori a 999% con separatore delle migliaia', () => {
  assert.equal(formattaPercentuale(20.72), '2.072,0%');
});

test('formattaCompatto abbrevia le migliaia e i milioni', () => {
  assert.equal(formattaCompatto(950), '950');
  assert.equal(formattaCompatto(12500), '12,5 mila');
  assert.equal(formattaCompatto(3400000), '3,4 mln');
});

test('formattaCompatto gestisce i valori ai limiti', () => {
  assert.equal(formattaCompatto(10000), '10,0 mila');
  assert.equal(formattaCompatto(1000000), '1,0 mln');
});

test('formattaCompatto gestisce i valori negativi', () => {
  assert.equal(formattaCompatto(-12500), '-12,5 mila');
});

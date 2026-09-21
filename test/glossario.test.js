import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GLOSSARIO, voceGlossario } from '../js/dati/glossario.js';

const VOCI_MINIME = [
  'ETF', 'TER', 'ISIN', 'accumulazione', 'distribuzione', 'replica fisica',
  'replica sintetica', 'volatilità', 'drawdown', 'diversificazione', 'PAC',
  'interesse composto', 'inflazione', 'orizzonte temporale', 'obbligazione',
  'azione', 'rischio valuta', 'rischio emittente', 'capital gain',
  'bollo titoli', 'spread denaro-lettera', 'UCITS',
];

test('il glossario contiene tutte le voci minime richieste', () => {
  for (const termine of VOCI_MINIME) {
    assert.ok(voceGlossario(termine), `manca la voce "${termine}"`);
  }
});

test('ogni voce ha termine e definizione non vuoti', () => {
  for (const voce of GLOSSARIO) {
    assert.ok(voce.termine.length > 0);
    assert.ok(voce.definizione.length > 30, `definizione troppo breve per ${voce.termine}`);
  }
});

test('i termini sono univoci senza distinzione di maiuscole', () => {
  const visti = new Set();
  for (const voce of GLOSSARIO) {
    const chiave = voce.termine.toLowerCase();
    assert.ok(!visti.has(chiave), `termine duplicato: ${voce.termine}`);
    visti.add(chiave);
  }
});

test('voceGlossario trova ignorando maiuscole e spazi', () => {
  assert.ok(voceGlossario('ter'));
  assert.ok(voceGlossario('  ETF '));
  assert.equal(voceGlossario('  ETF ').termine, 'ETF');
});

test('voceGlossario restituisce null per termini assenti', () => {
  assert.equal(voceGlossario('criptovaluta'), null);
});

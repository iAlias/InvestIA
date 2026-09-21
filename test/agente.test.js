import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePortafoglio } from '../js/sezioni/agente.js';

test('parsePortafoglio legge righe "ISIN peso"', () => {
  const voci = parsePortafoglio('IE00B4L5Y983 0.6\nIE00B4WXJJ64 0.4');
  assert.equal(voci.length, 2);
  assert.equal(voci[0].isin, 'IE00B4L5Y983');
  assert.ok(Math.abs(voci[0].peso - 0.6) < 1e-12);
  assert.ok(Math.abs(voci[1].peso - 0.4) < 1e-12);
});

test('parsePortafoglio ignora righe vuote e pesi non validi', () => {
  const voci = parsePortafoglio('  \nIE00B4L5Y983 0.6\nriga-senza-peso\n\n');
  assert.equal(voci.length, 1);
});

test('parsePortafoglio gestisce spazi multipli', () => {
  const voci = parsePortafoglio('IE00B4L5Y983    0.6');
  assert.equal(voci[0].isin, 'IE00B4L5Y983');
  assert.ok(Math.abs(voci[0].peso - 0.6) < 1e-12);
});

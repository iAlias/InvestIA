import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fanChart, torta, drawdownChart, confrontoPortafogli,
  confrontoAccumulazioneDistribuzione,
} from '../js/ui/grafici.js';

const PERCENTILI = {
  p10: [10000, 9800, 9600, 9400],
  p25: [10000, 10500, 10800, 11200],
  p50: [10000, 11200, 12400, 13800],
  p75: [10000, 11900, 14000, 16800],
  p90: [10000, 12500, 15600, 19600],
};

test('fanChart restituisce un SVG valido con mediana e bande', () => {
  const svg = fanChart(PERCENTILI);
  assert.match(svg, /^<svg /);
  assert.match(svg, /viewBox="0 0 640 320"/);
  assert.match(svg, /<\/svg>$/);
  assert.ok(svg.includes('stroke-width="2.5"'), 'manca la linea della mediana');
});

test('fanChart scala i valori dentro l area del grafico', () => {
  const svg = fanChart(PERCENTILI, { larghezza: 400, altezza: 200 });
  assert.match(svg, /viewBox="0 0 400 200"/);
  assert.ok(svg.includes('3 anni'));
});

test('torta disegna una fetta per ogni voce con peso positivo', () => {
  const svg = torta({ azionarioGlobale: 0.6, obbligazionarioGovEur: 0.4 });
  assert.match(svg, /^<svg /);
  assert.match(svg, /<\/svg>$/);
  const fette = (svg.match(/<path d="M /g) ?? []).length;
  assert.equal(fette, 2);
});

test('torta ignora le voci con peso zero', () => {
  const svg = torta({ azionarioGlobale: 1, oro: 0, monetarioEur: 0 });
  const fette = (svg.match(/<path d="M /g) ?? []).length;
  assert.equal(fette, 1);
});

test('drawdownChart parte dallo zero e mostra il calo', () => {
  const svg = drawdownChart([100, 120, 60, 80, 130]);
  assert.match(svg, /^<svg /);
  assert.match(svg, /0%/);
  // il minimo drawdown è (60-120)/120 = -50%
  assert.match(svg, /-50%/);
});

test('confrontoPortafogli disegna una riga per portafoglio', () => {
  const righe = [
    { nome: 'Prudente', p10: 11000, p50: 13000, p90: 15000 },
    { nome: 'Aggressivo', p10: 9000, p50: 15000, p90: 24000 },
  ];
  const svg = confrontoPortafogli(righe);
  assert.match(svg, /Prudente/);
  assert.match(svg, /Aggressivo/);
  assert.ok(svg.includes('<circle'), 'manca il marcatore del valore mediano');
});

test('confrontoAccumulazioneDistribuzione mostra le due politiche', () => {
  const svg = confrontoAccumulazioneDistribuzione({
    accumulazione: { valoreFinale: 20000 },
    distribuzione: { valoreFinale: 18000 },
  });
  assert.match(svg, /Accumulazione/);
  assert.match(svg, /Distribuzione/);
});

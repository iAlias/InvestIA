// Grafici SVG generati a runtime, senza librerie esterne.
// Ogni funzione è pura: riceve dati e restituisce una stringa SVG pronta da
// inserire nel DOM. I grafici devono restare leggibili anche senza colore:
// oltre alla tinta, le serie si distinguono per tratteggio e spessore.

import { formattaEuro, formattaCompatto } from './formato.js';

const COLORE = {
  p90: 'var(--serie-chiara)',
  p75: 'var(--serie-media)',
  p50: 'var(--serie-principale)',
  p25: 'var(--serie-media)',
  p10: 'var(--serie-chiara)',
  griglia: 'var(--linea-griglia)',
  testo: 'var(--testo)',
  negativo: 'var(--serie-negativa)',
};

// Fan chart dei percentili di una simulazione Monte Carlo.
// `percentili` ha forma { p10, p25, p50, p75, p90 } con array di lunghezza anni+1.
export function fanChart(percentili, opzioni = {}) {
  const anni = percentili.p50.length - 1;
  const larghezza = opzioni.larghezza ?? 640;
  const altezza = opzioni.altezza ?? 320;
  const margine = { sopra: 20, sotto: 40, sinistra: 70, destra: 20 };

  const valori = [...percentili.p10, ...percentili.p90].filter((v) => Number.isFinite(v));
  const minimo = Math.min(...valori);
  const massimo = Math.max(...valori);
  const intervallo = massimo - minimo || 1;

  const areaGrafico = {
    larghezza: larghezza - margine.sinistra - margine.destra,
    altezza: altezza - margine.sopra - margine.sotto,
  };

  const x = (anno) => margine.sinistra + (anno / anni) * areaGrafico.larghezza;
  const y = (valore) =>
    margine.sopra + areaGrafico.altezza - ((valore - minimo) / intervallo) * areaGrafico.altezza;

  let svg = `<svg viewBox="0 0 ${larghezza} ${altezza}" role="img" xmlns="http://www.w3.org/2000/svg">`;

  // Griglia orizzontale con etichette dei valori.
  for (let i = 0; i <= 4; i++) {
    const valore = minimo + (intervallo * i) / 4;
    svg += `<line x1="${margine.sinistra}" y1="${y(valore)}" x2="${larghezza - margine.destra}" y2="${y(valore)}" stroke="${COLORE.griglia}" stroke-width="1"/>`;
    svg += `<text x="${margine.sinistra - 8}" y="${y(valore) + 4}" text-anchor="end" font-size="11" fill="${COLORE.testo}">${formattaCompatto(valore)}</text>`;
  }

  // Bande dei percentili: p10-p90, p25-p75, poi la mediana.
  svg += banda(percentili.p90, percentili.p10, x, y, COLORE.p90, 0);
  svg += banda(percentili.p75, percentili.p25, x, y, COLORE.p75, 1);
  svg += linea(percentili.p50, x, y, COLORE.p50, 2.5);

  // Etichetta dell'anno finale.
  svg += `<text x="${x(anni)}" y="${margine.sopra + areaGrafico.altezza + 24}" text-anchor="end" font-size="11" fill="${COLORE.testo}">${anni} anni</text>`;

  svg += '</svg>';
  return svg;
}

// Composizione di un portafoglio come anello (donut).
export function torta(allocazione, opzioni = {}) {
  const larghezza = opzioni.larghezza ?? 320;
  const altezza = opzioni.altezza ?? 320;
  const centro = { x: larghezza / 2, y: altezza / 2 };
  const raggio = Math.min(larghezza, altezza) / 2 - 40;

  const voci = Object.entries(allocazione).filter(([, peso]) => peso > 0);
  const totale = voci.reduce((acc, [, peso]) => acc + peso, 0);

  let svg = `<svg viewBox="0 0 ${larghezza} ${altezza}" role="img" xmlns="http://www.w3.org/2000/svg">`;
  let angolo = -Math.PI / 2;

  voci.forEach(([, peso], indice) => {
    const frazione = peso / totale;
    const fine = angolo + frazione * 2 * Math.PI;
    const grande = frazione > 0.5 ? 1 : 0;

    const inizio = punto(centro, raggio, angolo);
    const termine = punto(centro, raggio, fine);
    svg += `<path d="M ${centro.x} ${centro.y} L ${inizio.x} ${inizio.y} A ${raggio} ${raggio} 0 ${grande} 1 ${termine.x} ${termine.y} Z" fill="${coloreSerie(indice)}" stroke="var(--sfondo)" stroke-width="2"/>`;
    angolo = fine;
  });

  svg += `<circle cx="${centro.x}" cy="${centro.y}" r="${raggio * 0.55}" fill="var(--sfondo)"/>`;
  svg += '</svg>';
  return svg;
}

// Curva di drawdown nel tempo: area sotto lo zero, più scura quanto più profonda.
export function drawdownChart(valori, opzioni = {}) {
  const larghezza = opzioni.larghezza ?? 640;
  const altezza = opzioni.altezza ?? 260;
  const margine = { sopra: 20, sotto: 36, sinistra: 70, destra: 20 };

  let picco = valori[0];
  const serie = valori.map((v) => {
    picco = Math.max(picco, v);
    return picco === 0 ? 0 : (v - picco) / picco;
  });

  const minimo = Math.min(0, ...serie);
  const areaGrafico = {
    larghezza: larghezza - margine.sinistra - margine.destra,
    altezza: altezza - margine.sopra - margine.sotto,
  };

  const n = serie.length - 1;
  const x = (i) => margine.sinistra + (i / n) * areaGrafico.larghezza;
  const y = (v) => margine.sopra + ((v - minimo) / (0 - minimo)) * areaGrafico.altezza;

  let svg = `<svg viewBox="0 0 ${larghezza} ${altezza}" role="img" xmlns="http://www.w3.org/2000/svg">`;

  // Linea dello zero.
  svg += `<line x1="${margine.sinistra}" y1="${y(0)}" x2="${larghezza - margine.destra}" y2="${y(0)}" stroke="${COLORE.griglia}" stroke-width="1"/>`;

  // Area del drawdown.
  let percorso = `M ${x(0)} ${y(0)}`;
  for (let i = 1; i <= n; i++) percorso += ` L ${x(i)} ${y(serie[i])}`;
  percorso += ` L ${x(n)} ${y(0)} Z`;
  svg += `<path d="${percorso}" fill="${COLORE.negativo}" opacity="0.35"/>`;
  svg += `<path d="${percorso.replace(' Z', '')}" fill="none" stroke="${COLORE.negativo}" stroke-width="1.5" stroke-dasharray="4 3"/>`;

  // Etichette percentuali.
  svg += `<text x="${margine.sinistra - 8}" y="${y(0) + 4}" text-anchor="end" font-size="11" fill="${COLORE.testo}">0%</text>`;
  svg += `<text x="${margine.sinistra - 8}" y="${y(minimo) + 4}" text-anchor="end" font-size="11" fill="${COLORE.testo}">${Math.round(minimo * 100)}%</text>`;

  svg += '</svg>';
  return svg;
}

// Confronto tra portafogli: barre orizzontali del valore finale mediano con
// l'intervallo p10-p90 come estensione dell'incertezza.
export function confrontoPortafogli(righe, opzioni = {}) {
  const larghezza = opzioni.larghezza ?? 640;
  const altezza = Math.max(160, righe.length * 60 + 40);
  const margine = { sinistra: 150, destra: 20, sopra: 20, sotto: 10 };

  const areaGrafico = { larghezza: larghezza - margine.sinistra - margine.destra };
  const massimo = Math.max(...righe.map((r) => r.p90 ?? r.valore ?? 0));

  let svg = `<svg viewBox="0 0 ${larghezza} ${altezza}" role="img" xmlns="http://www.w3.org/2000/svg">`;

  righe.forEach((riga, indice) => {
    const yCentro = margine.sopra + indice * ((altezza - margine.sopra - margine.sotto) / righe.length) + 18;
    const scala = (v) => margine.sinistra + (v / massimo) * areaGrafico.larghezza;

    if (riga.p10 !== undefined && riga.p90 !== undefined) {
      const x1 = scala(Math.max(0, riga.p10));
      const x2 = scala(riga.p90);
      svg += `<line x1="${x1}" y1="${yCentro}" x2="${x2}" y2="${yCentro}" stroke="${coloreSerie(indice)}" stroke-width="8" opacity="0.3" stroke-linecap="round"/>`;
    }

    const valore = riga.valore ?? riga.p50;
    svg += `<circle cx="${scala(valore)}" cy="${yCentro}" r="6" fill="${coloreSerie(indice)}"/>`;
    svg += `<text x="${margine.sinistra - 10}" y="${yCentro + 4}" text-anchor="end" font-size="13" fill="${COLORE.testo}">${riga.nome}</text>`;
    svg += `<text x="${scala(valore) + 10}" y="${yCentro + 4}" font-size="12" fill="${COLORE.testo}">${formattaEuro(valore)}</text>`;
  });

  svg += '</svg>';
  return svg;
}

// Confronto accumulazione vs distribuzione: due barre con l'imposta pagata.
export function confrontoAccumulazioneDistribuzione(confronto, opzioni = {}) {
  return confrontoPortafogli(
    [
      { nome: 'Accumulazione', valore: confronto.accumulazione.valoreFinale },
      { nome: 'Distribuzione', valore: confronto.distribuzione.valoreFinale },
    ],
    { larghezza: opzioni.larghezza ?? 560, altezza: opzioni.altezza ?? 180 },
  );
}

// Costruisce una banda piena fra due serie (riempimento, tratteggio distinto).
function banda(superiore, inferiore, x, y, colore, livello) {
  const n = superiore.length - 1;
  let percorso = `M ${x(0)} ${y(superiore[0])}`;
  for (let i = 1; i <= n; i++) percorso += ` L ${x(i)} ${y(superiore[i])}`;
  for (let i = n; i >= 0; i--) percorso += ` L ${x(i)} ${y(inferiore[i])}`;
  percorso += ' Z';

  const opacita = livello === 0 ? 0.12 : 0.22;
  return `<path d="${percorso}" fill="${colore}" opacity="${opacita}" stroke="none"/>`;
}

function linea(serie, x, y, colore, spessore) {
  const n = serie.length - 1;
  let percorso = `M ${x(0)} ${y(serie[0])}`;
  for (let i = 1; i <= n; i++) percorso += ` L ${x(i)} ${y(serie[i])}`;
  return `<path d="${percorso}" fill="none" stroke="${colore}" stroke-width="${spessore}" stroke-linejoin="round"/>`;
}

function punto(centro, raggio, angolo) {
  return {
    x: centro.x + raggio * Math.cos(angolo),
    y: centro.y + raggio * Math.sin(angolo),
  };
}

// Tavolozza di serie distinguibili anche in scala di grigi grazie ai pattern.
const TAVOLOZZA = [
  'var(--serie-1)', 'var(--serie-2)', 'var(--serie-3)',
  'var(--serie-4)', 'var(--serie-5)', 'var(--serie-6)',
];

function coloreSerie(indice) {
  return TAVOLOZZA[indice % TAVOLOZZA.length];
}

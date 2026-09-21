// Componenti riutilizzabili dell'interfaccia.
// A differenza di grafici.js, questi manipolano il DOM: sono piccoli mattoni
// che le sezioni compongono. Nessun componente scrive fuori dal proprio nodo.

import { voceGlossario } from '../dati/glossario.js';

// Crea un elemento con classi e contenuto opzionale.
export function elemento(tag, classi = [], contenuto = null) {
  const nodo = document.createElement(tag);
  for (const classe of classi) nodo.classList.add(classe);
  if (contenuto !== null && contenuto !== undefined) {
    nodo.textContent = typeof contenuto === 'string' ? contenuto : '';
    if (typeof contenuto === 'object') nodo.append(contenuto);
  }
  return nodo;
}

// Scheda informativa con titolo, corpo e classi personalizzabili.
export function scheda(titolo, corpo, classi = []) {
  const nodo = elemento('div', ['scheda', ...classi]);
  if (titolo) nodo.append(elemento('h3', ['scheda-titolo'], titolo));
  nodo.append(corpo);
  return nodo;
}

// Slider numerico con etichetta, valore mostrato e intervallo.
export function slider({ id, etichetta, min = 0, max = 100, passo = 1, unita = '', valore = min, onChange }) {
  const contenitore = elemento('div', ['slider']);

  const riga = elemento('div', ['slider-riga']);
  const label = elemento('label', ['slider-etichetta'], etichetta);
  label.htmlFor = id;
  const valoreMostrato = elemento('span', ['slider-valore']);
  riga.append(label, valoreMostrato);

  const input = elemento('input');
  input.type = 'range';
  input.id = id;
  input.min = String(min);
  input.max = String(max);
  input.step = String(passo);
  input.value = String(valore);

  const aggiorna = () => {
    valoreMostrato.textContent = `${formatta(input.valueAsNumber)}${unita}`;
    onChange?.(input.valueAsNumber);
  };
  input.addEventListener('input', aggiorna);
  aggiorna();

  contenitore.append(riga, input);
  return contenitore;
}

function formatta(numero) {
  return new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 }).format(numero);
}

// Pulsante standard.
export function pulsante(testo, classi = [], onClick) {
  const nodo = elemento('button', ['pulsante', ...classi], testo);
  nodo.type = 'button';
  if (onClick) nodo.addEventListener('click', onClick);
  return nodo;
}

// Elenco a discesa con etichetta.
export function selettore({ id, etichetta, opzioni, valore, onChange }) {
  const contenitore = elemento('div', ['campo']);
  const label = elemento('label', ['campo-etichetta'], etichetta);
  label.htmlFor = id;
  const select = elemento('select');
  select.id = id;
  for (const opzione of opzioni) {
    const voce = elemento('option', [], opzione.testo ?? opzione);
    voce.value = opzione.valore ?? opzione;
    if (voce.value === valore) voce.selected = true;
    select.append(voce);
  }
  if (onChange) select.addEventListener('change', () => onChange(select.value));
  contenitore.append(label, select);
  return contenitore;
}

// Area di testo multilinea con etichetta.
export function areaTesto({ id, etichetta, valore = '', righe = 6, segnaposto = '', onChange }) {
  const contenitore = elemento('div', ['campo']);
  const label = elemento('label', ['campo-etichetta'], etichetta);
  label.htmlFor = id;
  const textarea = elemento('textarea');
  textarea.id = id;
  textarea.rows = righe;
  textarea.value = valore;
  if (segnaposto) textarea.placeholder = segnaposto;
  if (onChange) textarea.addEventListener('input', () => onChange(textarea.value));
  contenitore.append(label, textarea);
  return contenitore;
}

// Campo di testo con etichetta.
export function campo({ id, etichetta, tipo = 'text', valore = '', onChange }) {
  const contenitore = elemento('div', ['campo']);
  const label = elemento('label', ['campo-etichetta'], etichetta);
  label.htmlFor = id;
  const input = elemento('input');
  input.type = tipo;
  input.id = id;
  input.value = String(valore);
  if (onChange) input.addEventListener('input', () => onChange(input.value));
  contenitore.append(label, input);
  return contenitore;
}

// Rende cliccabili i termini del glossario dentro un testo: sostituisce le
// occorrenze dei termini con un elemento che mostra la definizione al clic.
export function conGlossario(testo) {
  const contenitore = elemento('span', ['testo-glossario']);
  const espressione = new RegExp(`\\b(${terminiConosciuti()})\\b`, 'gi');
  const parti = testo.split(espressione);
  for (const parte of parti) {
    const voce = voceGlossario(parte);
    if (voce) {
      contenitore.append(termineCliccabile(voce));
    } else {
      contenitore.append(document.createTextNode(parte));
    }
  }
  return contenitore;
}

// Voce cliccabile che apre/chiede la spiegazione del termine.
export function termineCliccabile(voce) {
  const nodo = elemento('button', ['termine'], voce.termine);
  nodo.type = 'button';
  nodo.title = 'Clicca per la spiegazione';
  nodo.addEventListener('click', () => mostraDefinizione(voce, nodo));
  return nodo;
}

function mostraDefinizione(voce, nodo) {
  const esistente = nodo.parentElement.querySelector(':scope > .definizione');
  if (esistente) {
    esistente.remove();
    return;
  }
  const definizione = elemento('span', ['definizione'], voce.definizione);
  nodo.parentElement.insertBefore(definizione, nodo.nextSibling);
}

// Lista ordinata dei termini, dal più lungo al più corto, così nel testo si
// riconoscono prima le espressioni composte ("replica fisica" prima di "replica").
let cacheTermini = null;
function terminiConosciuti() {
  if (cacheTermini) return cacheTermini;
  const termini = [];
  for (const voce of (window.__GLOSSARIO__ ?? [])) {
    if (voce?.termine) termini.push(voce.termine);
  }
  cacheTermini = termini
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  return cacheTermini;
}

// Popola la lista dei termini disponibili per il riconoscimento nel testo.
// Chiamata una sola volta all'avvio da app.js con le voci del glossario.
export function registraGlossario(voci) {
  window.__GLOSSARIO__ = voci;
  cacheTermini = null;
}

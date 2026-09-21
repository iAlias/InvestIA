// Router di sezione e stato globale.
// Ogni sezione è un modulo che riceve il proprio contenitore e lo riempie;
// nessun modulo scrive nel DOM di un altro. Il router cambia sezione, gestisce
// il tema e inizializza il glossario per il riconoscimento dei termini.

import { leggiStato, iscriviti, aggiornaStato } from './stato.js';
import { registraGlossario } from './ui/componenti.js';
import { GLOSSARIO } from './dati/glossario.js';

import { renderPercorso } from './sezioni/percorso.js';
import { renderSimulatore } from './sezioni/simulatore.js';
import { renderPortafogli } from './sezioni/portafogli.js';
import { renderCatalogo } from './sezioni/catalogo.js';
import { renderImpara } from './sezioni/impara.js';
import { renderAgente } from './sezioni/agente.js';
import { renderImpostazioni } from './sezioni/impostazioni.js';

const SEZIONI = {
  percorso: renderPercorso,
  simulatore: renderSimulatore,
  portafogli: renderPortafogli,
  catalogo: renderCatalogo,
  impara: renderImpara,
  agente: renderAgente,
  impostazioni: renderImpostazioni,
};

let sezioneCorrente = 'percorso';

// Disegna una sezione svuotandone prima il contenitore: senza questo, ogni
// aggiornamento di stato aggiungerebbe una copia sotto quella esistente.
function disegnaSezione(chiave) {
  const contenitore = document.getElementById(`sezione-${chiave}`);
  if (!contenitore) return;
  contenitore.innerHTML = '';
  SEZIONI[chiave](contenitore, leggiStato());
}

function cambiaSezione(chiave) {
  sezioneCorrente = chiave;

  for (const nome of Object.keys(SEZIONI)) {
    const contenitore = document.getElementById(`sezione-${nome}`);
    contenitore.classList.toggle('attiva', nome === chiave);
    if (nome !== chiave) contenitore.innerHTML = '';
  }
  disegnaSezione(chiave);

  for (const voce of document.querySelectorAll('.nav-voce')) {
    voce.classList.toggle('attiva', voce.dataset.sezione === chiave);
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function inizializzaNavigazione() {
  for (const voce of document.querySelectorAll('.nav-voce')) {
    voce.addEventListener('click', () => cambiaSezione(voce.dataset.sezione));
  }
}

function inizializzaTema() {
  const bottone = document.getElementById('bottone-tema');
  const applica = (tema) => {
    document.documentElement.dataset.tema = tema;
    bottone.textContent = tema === 'scuro' ? 'Chiaro' : 'Scuro';
  };
  applica(leggiStato().tema);
  bottone.addEventListener('click', () => {
    const prossimo = leggiStato().tema === 'scuro' ? 'chiaro' : 'scuro';
    aggiornaStato({ tema: prossimo });
    applica(prossimo);
  });
}

// Le sezioni si ridisegnano quando lo stato cambia, restando sulla sezione attiva.
iscriviti(() => {
  disegnaSezione(sezioneCorrente);
});

registraGlossario(GLOSSARIO);
inizializzaNavigazione();
inizializzaTema();
cambiaSezione('percorso');

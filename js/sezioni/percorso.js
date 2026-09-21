// Sezione Percorso guidato: cinque tappe con barra di avanzamento.

import { aggiornaStato } from '../stato.js';
import { TAPPE, punteggioTolleranza, punteggiCapacita } from '../percorso/questionario.js';
import { calcolaProfilo, livelloCapacita } from '../percorso/profilo.js';
import { PORTAFOGLI, PROFILI, quotaAzionaria } from '../motore/portafogli.js';
import { INFLAZIONE_STORICA, ANNO_FINE } from '../dati/serie-storiche.js';
import { formattaEuro, formattaPercentuale } from '../ui/formato.js';
import { elemento, scheda, pulsante, slider, conGlossario } from '../ui/componenti.js';

const ULTIMO_ANNO = Math.min(ANNO_FINE, new Date().getFullYear() - 1);

export function renderPercorso(contenitore, stato) {
  const risposte = stato.rispostePercorso ?? { tappa: 0 };
  const indice = risposte.tappa ?? 0;
  const tappa = TAPPE[indice];

  contenitore.append(elemento('h1', [], 'Percorso guidato'));
  contenitore.append(barraAvanzamento(indice));
  contenitore.append(elemento('h2', [], tappa.titolo));
  contenitore.append(elemento('p', ['sottotitolo'], tappa.sottotitolo));

  if (tappa.id === 'motivo') {
    contenitore.append(tappaMotivo(risposte));
  } else if (tappa.id === 'risultato') {
    contenitore.append(tappaRisultato(risposte, stato));
  } else {
    contenitore.append(tappaDomanda(risposte));
  }
}

function barraAvanzamento(indice) {
  const barra = elemento('div', ['barra-avanzamento'], '');
  barra.setAttribute('role', 'progressbar');
  barra.setAttribute('aria-valuemin', '0');
  barra.setAttribute('aria-valuemax', String(TAPPE.length));
  barra.setAttribute('aria-valuenow', String(indice + 1));
  for (let i = 0; i < TAPPE.length; i++) {
    const passo = elemento('div', ['passo', ...(i <= indice ? ['fatto'] : [])]);
    barra.append(passo);
  }
  return barra;
}

function tappaMotivo(risposte) {
  const contenuto = elemento('div');
  const riquadroPerdita = elemento('div');

  const aggiornaPerdita = () => {
    riquadroPerdita.innerHTML = '';
    riquadroPerdita.append(perditaPotereAcquisto(risposte.importoFermo ?? 10000, risposte.anniFermo ?? 3));
  };

  const importoSlider = slider({
    id: 'importo-fermo',
    etichetta: 'Quanto hai fermo sul conto?',
    min: 0, max: 200000, passo: 500, unita: ' €',
    valore: risposte.importoFermo ?? 10000,
    onChange: (v) => { risposte.importoFermo = v; aggiornaPerdita(); },
  });

  const anniSlider = slider({
    id: 'anni-fermo',
    etichetta: 'Da quanti anni è fermo?',
    min: 0, max: 40, passo: 1, unita: ' anni',
    valore: risposte.anniFermo ?? 3,
    onChange: (v) => { risposte.anniFermo = v; aggiornaPerdita(); },
  });

  contenuto.append(importoSlider, anniSlider, riquadroPerdita);
  aggiornaPerdita();
  contenuto.append(pulsante('Continua', [], () => {
    risposte.tappa = 1;
    aggiornaRisposte(risposte);
  }));

  return scheda(null, contenuto);
}

function perditaPotereAcquisto(importo, anni) {
  const riquadro = elemento('div');
  if (anni <= 0 || importo <= 0) {
    riquadro.append(elemento('p', ['avviso'], 'Inserisci un periodo per vedere l\'effetto dell\'inflazione.'));
    return riquadro;
  }

  const inflazione = inflazioneMedia(anni);
  const valoreReale = importo / Math.pow(1 + inflazione, anni);
  const perso = importo - valoreReale;

  riquadro.append(elemento('p', [], conGlossario(
    `Se quei soldi sono rimasti fermi ${anni} anni sul conto, con un'inflazione media del ${formattaPercentuale(inflazione, 1)} l'anno, oggi il loro potere d'acquisto è sceso a circa ${formattaEuro(valoreReale)}.`)));
  riquadro.append(elemento('p', ['numero-grande'], `−${formattaEuro(perso)}`));
  riquadro.append(elemento('p', ['avviso'], conGlossario('Hai perso potere d\'acquisto senza accorgertene: è l\'effetto silenzioso dell\'inflazione.')));
  return riquadro;
}

// Inflazione media annua sugli ultimi `anni` anni, dai dati storici ISTAT.
function inflazioneMedia(anni) {
  const disponibili = [];
  for (let a = ULTIMO_ANNO; a > ULTIMO_ANNO - anni && a >= 1970; a--) {
    if (typeof INFLAZIONE_STORICA[a] === 'number') disponibili.push(INFLAZIONE_STORICA[a]);
  }
  if (disponibili.length === 0) return 0.02;
  return disponibili.reduce((s, v) => s + v, 0) / disponibili.length;
}

function tappaDomanda(risposte) {
  const contenuto = elemento('div');
  const tappa = TAPPE.find((t) => t.id === (risposte.tappa === 1 ? 'orizzonte' : risposte.tappa === 2 ? 'tolleranza' : 'capacita'));

  for (const domanda of tappa.domande) {
    const gruppo = elemento('div', ['opzioni']);
    for (let i = 0; i < domanda.opzioni.length; i++) {
      const opzione = domanda.opzioni[i];
      const bottone = elemento('button', ['opzione', ...(risposte[domanda.id] === i ? ['scelta'] : [])], opzione.testo);
      bottone.type = 'button';
      bottone.addEventListener('click', () => {
        risposte[domanda.id] = i;
        aggiornaRisposte(risposte);
      });
      gruppo.append(bottone);
    }
    contenuto.append(elemento('h3', [], domanda.testo));
    contenuto.append(gruppo);
  }

  const indietro = pulsante('Indietro', ['secondario'], () => {
    risposte.tappa = Math.max(0, risposte.tappa - 1);
    aggiornaRisposte(risposte);
  });
  const avanti = pulsante('Continua', [], () => {
    risposte.tappa = risposte.tappa + 1;
    aggiornaRisposte(risposte);
  });
  avanti.disabled = tappa.domande.some((d) => risposte[d.id] === undefined);

  const riga = elemento('div', ['riga-pulsanti'], '');
  riga.append(indietro, avanti);
  contenuto.append(riga);

  return scheda(null, contenuto);
}

function tappaRisultato(risposte, stato) {
  const tolleranza = punteggioTolleranza(risposte);
  const capacita = livelloCapacita(punteggiCapacita(risposte));
  const profilo = calcolaProfilo({ tolleranza, capacita });

  const contenuto = elemento('div');
  contenuto.append(elemento('h3', [], `Sei un profilo ${profilo.nome}`));
  contenuto.append(elemento('p', [], motivazione(profilo, risposte)));

  const profiloInfo = PROFILI.find((p) => p.chiave === profilo.chiave);
  contenuto.append(elemento('p', ['avviso'], profiloInfo.descrizione));

  contenuto.append(elemento('h3', [], 'Tre portafogli da confrontare'));
  const lista = PORTAFOGLI[profilo.chiave];
  for (const portafoglio of lista) {
    const riquadro = scheda(portafoglio.nome, elemento('div'));
    riquadro.querySelector('.scheda-titolo').after(
      elemento('p', [], portafoglio.descrizione));
    const dettagli = riquadro.querySelector('div');
    dettagli.append(elemento('p', [], conGlossario(
      `Quota azionaria: ${formattaPercentuale(quotaAzionaria(portafoglio.allocazione), 0)} · TER ${formattaPercentuale(portafoglio.ter, 2)} · ${portafoglio.numeroStrumenti} strumenti`)));
    contenuto.append(riquadro);
  }

  contenuto.append(pulsante('Scegli questo profilo', [], () => {
    aggiornaStato({ profilo: profilo.chiave, rispostePercorso: risposte });
  }));
  contenuto.append(pulsante('Vai al simulatore', ['secondario'], () => {
    document.querySelector('.nav-voce[data-sezione="simulatore"]').click();
  }));

  return scheda(null, contenuto);
}

function motivazione(profilo, risposte) {
  const orizzonte = risposte.orizzonte ?? 2;
  const frasi = [];
  if (profilo.limitatoDa === 'tolleranza') {
    frasi.push('la tua tolleranza ai cali è la cosa che ti limita di più');
  } else {
    frasi.push('la tua situazione pratica (fondo di emergenza, reddito o debiti) è il vincolo più forte');
  }
  if (orizzonte >= 2) frasi.push('anche se l\'orizzonte è lungo');
  return `Ti ho messo qui perché ${frasi.join(' e ')}.`;
}

function aggiornaRisposte(risposte) {
  aggiornaStato({ rispostePercorso: risposte });
}

// Sezione Simulatore libero: parametri, Monte Carlo, fan chart e numeri chiave.

import { aggiornaStato } from '../stato.js';
import { simula } from '../motore/montecarlo.js';
import { PORTAFOGLI } from '../motore/portafogli.js';
import { formattaEuro, formattaPercentuale } from '../ui/formato.js';
import { fanChart } from '../ui/grafici.js';
import { elemento, scheda, slider, conGlossario } from '../ui/componenti.js';

const DEFAULT = {
  capitaleIniziale: 10000,
  versamentoMensile: 0,
  anni: 20,
  allocazione: { azionarioGlobale: 0.6, obbligazionarioGovEur: 0.4 },
  terPortafoglio: 0.002,
  percorsi: 5000,
  seed: 12345,
};

export function renderSimulatore(contenitore, stato) {
  const parametri = stato.simulazione ?? { ...DEFAULT };

  contenitore.append(elemento('h1', [], 'Simulatore'));
  contenitore.append(elemento('p', ['sottotitolo'], conGlossario(
    'Simula 5.000 possibili percorsi del tuo portafoglio, al netto di costi, tasse italiane e inflazione.')));

  contenitore.append(pannelloParametri(parametri, stato));
  contenitore.append(pannelloRisultato(parametri));
}

function pannelloParametri(parametri, stato) {
  const contenuto = elemento('div');

  contenuto.append(slider({
    id: 'sim-capitale', etichetta: 'Capitale iniziale', min: 0, max: 200000, passo: 1000, unita: ' €',
    valore: parametri.capitaleIniziale, onChange: (v) => { parametri.capitaleIniziale = v; },
  }));
  contenuto.append(slider({
    id: 'sim-pac', etichetta: 'Versamento mensile (PAC)', min: 0, max: 2000, passo: 50, unita: ' €/mese',
    valore: parametri.versamentoMensile, onChange: (v) => { parametri.versamentoMensile = v; },
  }));
  contenuto.append(slider({
    id: 'sim-anni', etichetta: 'Orizzonte temporale', min: 1, max: 40, passo: 1, unita: ' anni',
    valore: parametri.anni, onChange: (v) => { parametri.anni = v; },
  }));

  contenuto.append(selettorePortafoglio(parametri, stato));

  contenuto.append(pulsanteSimula(parametri));
  return scheda('Parametri', contenuto);
}

function selettorePortafoglio(parametri, stato) {
  const contenitore = elemento('div', ['opzioni']);
  const opzioni = [
    { nome: '60% azioni / 40% obbligazioni', allocazione: { azionarioGlobale: 0.6, obbligazionarioGovEur: 0.4 } },
    { nome: 'Tutto azionario', allocazione: { azionarioGlobale: 1 } },
    { nome: 'Tutto obbligazionario', allocazione: { obbligazionarioGovEur: 1 } },
  ];

  if (stato.profilo) {
    for (const portafoglio of PORTAFOGLI[stato.profilo]) {
      opzioni.push({ nome: `Profilo ${stato.profilo}: ${portafoglio.nome}`, allocazione: portafoglio.allocazione, ter: portafoglio.ter });
    }
  }

  for (const opzione of opzioni) {
    const bottone = elemento('button', ['opzione'], opzione.nome);
    bottone.type = 'button';
    bottone.addEventListener('click', () => {
      parametri.allocazione = opzione.allocazione;
      parametri.terPortafoglio = opzione.ter ?? 0.002;
      aggiornaStato({ simulazione: parametri });
    });
    contenitore.append(bottone);
  }
  return contenitore;
}

function pulsanteSimula(parametri) {
  const pulsante = elemento('button', ['pulsante'], 'Esegui simulazione');
  pulsante.type = 'button';
  pulsante.addEventListener('click', () => {
    parametri.risultato = simula(parametri);
    aggiornaStato({ simulazione: parametri });
  });
  return pulsante;
}

function pannelloRisultato(parametri) {
  if (!parametri.risultato) {
    return scheda('Risultato', elemento('p', ['avviso'], 'Imposta i parametri e premi "Esegui simulazione".'));
  }

  const r = parametri.risultato;
  const contenuto = elemento('div');

  const grafico = elemento('div');
  grafico.innerHTML = fanChart(r.percentili);
  contenuto.append(grafico);

  const numeri = elemento('div', ['griglia', 'griglia-colonne']);
  numeri.append(
    riquadroNumero('Caso tipico (mediana)', formattaEuro(r.valoreFinale.p50), 'nel caso tipico il capitale arriva qui'),
    riquadroNumero('Caso sfavorevole (10°)', formattaEuro(r.valoreFinale.p10), 'in un caso su dieci è andata peggio di così'),
    riquadroNumero('Caso favorevole (90°)', formattaEuro(r.valoreFinale.p90), 'in un caso su dieci è andata meglio di così'),
    riquadroNumero('Totale versato', formattaEuro(r.totaleVersato), 'quanto hai messo di tasca tua'),
  );
  contenuto.append(numeri);

  contenuto.append(elemento('p', [], conGlossario(
    `A potere d'acquisto di oggi, il caso tipico vale ${formattaEuro(r.valoreFinaleReale.p50)}: l'inflazione ha eroso parte della crescita nominale.`)));

  contenuto.append(elemento('p', ['avviso'], conGlossario(
    `La probabilità di finire sotto il totale versato è del ${formattaPercentuale(r.probabilitaPerdita, 0)}.`)));

  return scheda('Risultato', contenuto);
}

function riquadroNumero(titolo, valore, nota) {
  const riquadro = scheda(titolo, elemento('div'));
  const corpo = riquadro.querySelector('div');
  corpo.append(elemento('p', ['numero-grande'], valore));
  corpo.append(elemento('p', ['avviso'], nota));
  return riquadro;
}

// Sezione Impostazioni: segnaposto per la fase 3 (chiave API e provider).

import { aggiornaStato } from '../stato.js';
import { elemento, scheda, pulsante } from '../ui/componenti.js';

export function renderImpostazioni(contenitore, stato) {
  contenitore.append(elemento('h1', [], 'Impostazioni'));
  contenitore.append(elemento('p', ['sottotitolo'],
    'Tema, chiave API e preferenze dell\'agente.'));

  const tema = scheda('Tema', elemento('p', [],
    `Tema attuale: ${stato.tema === 'scuro' ? 'scuro' : 'chiaro'}. Usa il pulsante "Tema" in alto per cambiarlo.`));
  contenitore.append(tema);

  const ai = scheda('Agente AI', elemento('div'));
  const corpo = ai.querySelector('div');
  corpo.append(elemento('p', ['avviso'],
    'La configurazione della chiave API (provider, modello, endpoint) arriverà con la fase 3. La chiave sarà salvata solo nel browser, mai nel repository.'));
  contenitore.append(ai);

  const azzera = scheda('Ripristino', elemento('div'));
  const corpoAzzera = azzera.querySelector('div');
  corpoAzzera.append(elemento('p', ['avviso'],
    'Cancella il profilo, le risposte del percorso e la simulazione salvata.'));
  corpoAzzera.append(pulsante('Azzera dati', ['secondario'], () => aggiornaStato({
    profilo: null, rispostePercorso: null, simulazione: null, portafoglio: null,
  })));
  contenitore.append(azzera);
}

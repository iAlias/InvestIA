// Sezione Agente AI: segnaposto per la fase 3.

import { elemento, scheda } from '../ui/componenti.js';

export function renderAgente(contenitore, stato) {
  contenitore.append(elemento('h1', [], 'Agente AI'));
  contenitore.append(elemento('p', ['sottotitolo'],
    'Commenta, confronta e verifica il tuo portafoglio.'));

  const avviso = scheda('In arrivo', elemento('p', ['avviso'],
    'Le quattro funzioni dell\'agente (tutor in chat, audit del portafoglio, commento automatico e confronto tra strumenti) saranno disponibili con la fase 3. Senza chiave API il resto del sito continua a funzionare normalmente.'));
  contenitore.append(avviso);
}

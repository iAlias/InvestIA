// Sezione Impara: enciclopedia con indice completo delle voci del glossario.

import { GLOSSARIO } from '../dati/glossario.js';
import { elemento, scheda } from '../ui/componenti.js';

export function renderImpara(contenitore, stato) {
  contenitore.append(elemento('h1', [], 'Impara'));
  contenitore.append(elemento('p', ['sottotitolo'],
    'L\'enciclopedia di InvestIA: tutte le voci spiegate in italiano semplice.'));

  const griglia = elemento('div', ['griglia', 'griglia-colonne']);
  for (const voce of GLOSSARIO) {
    const schedaVoce = scheda(voce.termine, elemento('p', [], voce.definizione));
    griglia.append(schedaVoce);
  }
  contenitore.append(griglia);
}

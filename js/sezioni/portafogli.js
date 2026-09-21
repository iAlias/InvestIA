// Sezione Portafogli: profili di rischio e portafogli modello a confronto.

import { PROFILI, PORTAFOGLI, quotaAzionaria, terMedio } from '../motore/portafogli.js';
import { formattaPercentuale } from '../ui/formato.js';
import { torta } from '../ui/grafici.js';
import { elemento, scheda, conGlossario } from '../ui/componenti.js';

export function renderPortafogli(contenitore, stato) {
  contenitore.append(elemento('h1', [], 'Portafogli modello'));
  contenitore.append(elemento('p', ['sottotitolo'], conGlossario(
    'Esempi di come si combinano le asset class per ogni profilo di rischio. Non sono raccomandazioni: servono a confrontare.')));

  for (const profilo of PROFILI) {
    const sezione = scheda(profilo.nome, elemento('div'));
    const corpo = sezione.querySelector('div');
    corpo.append(elemento('p', [], profilo.descrizione));
    corpo.append(elemento('p', ['avviso'], conGlossario(
      `Orizzonte minimo consigliato: ${profilo.orizzonteMinimoAnni} anni · in un anno brutto può scendere intorno al ${formattaPercentuale(profilo.perditaAnnualeTipica, 0)}.`)));

    const griglia = elemento('div', ['griglia', 'griglia-colonne']);
    for (const portafoglio of PORTAFOGLI[profilo.chiave]) {
      griglia.append(schedaPortafoglio(portafoglio, stato.profilo === profilo.chiave));
    }
    corpo.append(griglia);
    contenitore.append(sezione);
  }
}

function schedaPortafoglio(portafoglio, scelto) {
  const schedaNodo = scheda(portafoglio.nome, elemento('div'), scelto ? ['scelto'] : []);
  const corpo = schedaNodo.querySelector('div');
  corpo.append(elemento('p', [], portafoglio.descrizione));

  const grafico = elemento('div', ['grafico']);
  grafico.innerHTML = torta(portafoglio.allocazione, { larghezza: 260, altezza: 200 });
  corpo.append(grafico);

  corpo.append(elemento('p', [], conGlossario(
    `Quota azionaria: ${formattaPercentuale(quotaAzionaria(portafoglio.allocazione), 0)} · TER medio ${formattaPercentuale(terMedio(portafoglio), 2)} · ${portafoglio.numeroStrumenti} strumenti`)));

  return schedaNodo;
}

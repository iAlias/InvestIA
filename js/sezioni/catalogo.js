// Sezione Catalogo: elenco degli ETF UCITS con ricerca e filtro per asset class.

import { CATALOGO_ETF, cercaEtf } from '../dati/etf.js';
import { ASSET_CLASS } from '../dati/asset-class.js';
import { formattaPercentuale } from '../ui/formato.js';
import { elemento, scheda, campo, conGlossario } from '../ui/componenti.js';

export function renderCatalogo(contenitore, stato) {
  contenitore.append(elemento('h1', [], 'Catalogo ETF'));
  contenitore.append(elemento('p', ['sottotitolo'], conGlossario(
    'Una selezione di ETF UCITS quotati in Italia. I dati (TER, ISIN, politica dei proventi) vanno ricontrollati: cambiano nel tempo.')));

  const ricerca = campo({ id: 'catalogo-ricerca', etichetta: 'Cerca per nome, ticker, ISIN o emittente', tipo: 'search', onChange: (testo) => {
    aggiornaLista(contenitore.querySelector('.catalogo-lista'), testo);
  }});
  contenitore.append(ricerca);

  const lista = elemento('div', ['catalogo-lista']);
  aggiornaLista(lista, '');
  contenitore.append(lista);
}

function aggiornaLista(contenitore, testo) {
  contenitore.innerHTML = '';
  const risultati = cercaEtf(testo);

  for (const etf of risultati) {
    const voce = scheda(etf.nome, elemento('div'));
    const corpo = voce.querySelector('div');

    const riga = elemento('div', ['catalogo-voce']);
    riga.append(elemento('span', [], `${etf.ticker} · ${etf.emittente}`));
    riga.append(elemento('span', ['ter'], `TER ${formattaPercentuale(etf.ter, 2)}`));
    corpo.append(riga);

    const classe = ASSET_CLASS[etf.assetClass];
    corpo.append(elemento('p', ['avviso'], conGlossario(
      `${classe?.nome ?? etf.assetClass} · ISIN ${etf.isin} · proventi a ${etf.proventi} · replica ${etf.replica} · valuta ${etf.valuta}${etf.coperturaValutaria ? ' · copertura valutaria' : ''}`)));

    contenitore.append(voce);
  }

  if (risultati.length === 0) {
    contenitore.append(elemento('p', ['avviso'], 'Nessun prodotto trovato.'));
  }
}

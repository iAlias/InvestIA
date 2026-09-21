// Sezione Agente AI: le quattro funzioni dell'agente (tutor, audit,
// commento automatico, confronto strumenti). Senza chiave configurata le
// funzioni restano disattivate con la spiegazione del perché.

import { providerDaImpostazioni } from '../ai/provider.js';
import { tutor, audit, commento, confronto } from '../ai/funzioni.js';
import { CATALOGO_ETF } from '../dati/etf.js';
import { formattaEuro } from '../ui/formato.js';
import { elemento, scheda, pulsante, areaTesto } from '../ui/componenti.js';

// Cronologia del tutor mantenuta in memoria per la sessione, così sopravvive
// al ridisegno della sezione.
let cronologia = [];
let linguettaAttiva = 'tutor';

export function renderAgente(contenitore, stato) {
  contenitore.append(elemento('h1', [], 'Agente AI'));
  contenitore.append(elemento('p', ['sottotitolo'],
    'Spiega, confronta e segnala i rischi del tuo caso. Non dà raccomandazioni di acquisto o vendita.'));

  if (!stato.ai?.chiave) {
    contenitore.append(scheda('Chiave non configurata', elemento('p', ['avviso'],
      'Per usare l\'agente inserisci una chiave API nelle Impostazioni. Senza chiave, percorso, simulatore, backtest, catalogo ed enciclopedia funzionano normalmente.')));
    return;
  }

  const pannello = elemento('div');
  contenitore.append(linguette(pannello, stato), pannello);
  disegnaPannello(pannello, stato);
}

function linguette(pannello, stato) {
  const barra = elemento('div', ['linguette']);
  const voci = [
    ['tutor', 'Tutor'],
    ['audit', 'Audit portafoglio'],
    ['commento', 'Commento simulazione'],
    ['confronto', 'Confronto strumenti'],
  ];
  for (const [chiave, testo] of voci) {
    const bottone = elemento('button', ['linguetta', ...(chiave === linguettaAttiva ? ['attiva'] : [])], testo);
    bottone.type = 'button';
    bottone.addEventListener('click', () => {
      linguettaAttiva = chiave;
      for (const altra of barra.children) altra.classList.remove('attiva');
      bottone.classList.add('attiva');
      disegnaPannello(pannello, stato);
    });
    barra.append(bottone);
  }
  return barra;
}

function disegnaPannello(pannello, stato) {
  pannello.innerHTML = '';
  if (linguettaAttiva === 'tutor') pannello.append(pannelloTutor(stato));
  else if (linguettaAttiva === 'audit') pannello.append(pannelloAudit(stato));
  else if (linguettaAttiva === 'commento') pannello.append(pannelloCommento(stato));
  else pannello.append(pannelloConfronto(stato));
}

// Restituisce un provider configurato, o null se manca la chiave.
function providerPronto(stato) {
  try {
    return providerDaImpostazioni(stato.ai);
  } catch (errore) {
    return { errore: errore.message };
  }
}

function pannelloTutor(stato) {
  const contenuto = elemento('div');
  const conversazione = elemento('div', ['chat']);
  disegnaConversazione(conversazione);

  let bozza = '';
  const input = areaTesto({
    id: 'tutor-input', etichetta: 'La tua domanda', righe: 2,
    segnaposto: 'Es. perché il caso sfavorevole è così basso?',
    onChange: (valore) => { bozza = valore; },
  });

  const invia = pulsante('Invia', [], async () => {
    const domanda = bozza.trim();
    if (!domanda) return;
    cronologia.push({ role: 'user', content: domanda });
    bozza = '';
    disegnaConversazione(conversazione);

    const bolla = aggiungiBolla(conversazione, 'assistente', '');
    const provider = providerPronto(stato);
    if (provider.errore) {
      bolla.textContent = `Impossibile usare l'agente: ${provider.errore}`;
      return;
    }

    try {
      const risposta = await tutor({
        provider, stato, cronologia: cronologia.slice(0, -1), domanda,
        onToken: (token) => {
          bolla.textContent += token;
          conversazione.scrollTop = conversazione.scrollHeight;
        },
      });
      cronologia.push({ role: 'assistant', content: risposta });
    } catch (errore) {
      bolla.textContent = errore.message;
    }
    disegnaConversazione(conversazione);
  });

  const riga = elemento('div', ['riga-input']);
  riga.append(input, invia);
  contenuto.append(conversazione, riga);
  return scheda(null, contenuto);
}

function disegnaConversazione(contenitore) {
  contenitore.innerHTML = '';
  if (cronologia.length === 0) {
    contenitore.append(aggiungiBolla(contenitore, 'assistente',
      'Ciao, sono il tutor di InvestIA. Chiedimi cosa significano i numeri che vedi, quali rischi comporta un portafoglio o come funziona uno strumento.'));
    return;
  }
  for (const messaggio of cronologia) {
    aggiungiBolla(contenitore, messaggio.role === 'user' ? 'utente' : 'assistente', messaggio.content);
  }
}

function aggiungiBolla(contenitore, ruolo, testo) {
  const bolla = elemento('div', ['messaggio', ruolo], testo);
  contenitore.append(bolla);
  return bolla;
}

function pannelloAudit(stato) {
  const contenuto = elemento('div');
  contenuto.append(elemento('p', ['avviso'],
    'Scrivi una riga per strumento, con ISIN e peso (es. "IE00B4L5Y983 0.6"). L\'agente calcola costi e sovrapposizioni e li commenta.'));

  let testo = '';
  contenuto.append(areaTesto({
    id: 'audit-input', etichetta: 'Il tuo portafoglio', righe: 6,
    segnaposto: 'IE00B4L5Y983 0.6\nIE00B4WXJJ64 0.4',
    onChange: (valore) => { testo = valore; },
  }));

  const risultato = elemento('div', ['messaggio', 'assistente']);
  const esegui = pulsante('Analizza portafoglio', [], async () => {
    const voci = parsePortafoglio(testo);
    if (voci.length === 0) {
      risultato.textContent = 'Inserisci almeno uno strumento nel formato "ISIN peso".';
      return;
    }
    risultato.textContent = '';
    contenuto.append(risultato);
    const provider = providerPronto(stato);
    if (provider.errore) { risultato.textContent = provider.errore; return; }
    try {
      await audit({ provider, stato, voci, onToken: (t) => { risultato.textContent += t; } });
    } catch (errore) {
      risultato.textContent = errore.message;
    }
  });

  contenuto.append(esegui);
  return scheda(null, contenuto);
}

// Converte le righe "ISIN peso" in voci di portafoglio.
export function parsePortafoglio(testo) {
  return testo
    .split('\n')
    .map((riga) => riga.trim())
    .filter(Boolean)
    .map((riga) => {
      const [isin, peso] = riga.split(/\s+/);
      return { isin, nome: isin, peso: Number(peso) || 0 };
    })
    .filter((v) => v.peso > 0);
}

function pannelloCommento(stato) {
  const contenuto = elemento('div');
  if (!stato.simulazione?.risultato) {
    contenuto.append(elemento('p', ['avviso'],
      'Esegui prima una simulazione: poi l\'agente la commenterà in italiano semplice.'));
    return scheda(null, contenuto);
  }

  const r = stato.simulazione.risultato;
  contenuto.append(elemento('p', [],
    `Ultima simulazione: mediana ${formattaEuro(r.valoreFinale.p50)}, caso sfavorevole ${formattaEuro(r.valoreFinale.p10)}.`));

  const risultato = elemento('div', ['messaggio', 'assistente']);
  contenuto.append(pulsante('Commenta la simulazione', [], async () => {
    risultato.textContent = '';
    contenuto.append(risultato);
    const provider = providerPronto(stato);
    if (provider.errore) { risultato.textContent = provider.errore; return; }
    try {
      await commento({ provider, stato, onToken: (t) => { risultato.textContent += t; } });
    } catch (errore) {
      risultato.textContent = errore.message;
    }
  }));
  return scheda(null, contenuto);
}

function pannelloConfronto(stato) {
  const contenuto = elemento('div');
  contenuto.append(elemento('p', ['avviso'],
    'Seleziona due o più prodotti dal catalogo (tieni premuto Ctrl o Cmd per la selezione multipla).'));

  const select = elemento('select');
  select.multiple = true;
  select.size = 8;
  select.className = 'campo';
  for (const etf of CATALOGO_ETF) {
    const opzione = elemento('option', [], `${etf.ticker} — ${etf.nome}`);
    opzione.value = etf.isin;
    select.append(opzione);
  }
  contenuto.append(select);

  const risultato = elemento('div', ['messaggio', 'assistente']);
  contenuto.append(pulsante('Confronta', [], async () => {
    const isin = Array.from(select.selectedOptions).map((o) => o.value);
    if (isin.length < 2) {
      risultato.textContent = 'Seleziona almeno due strumenti.';
      return;
    }
    risultato.textContent = '';
    contenuto.append(risultato);
    const provider = providerPronto(stato);
    if (provider.errore) { risultato.textContent = provider.errore; return; }
    try {
      await confronto({ provider, stato, isin, onToken: (t) => { risultato.textContent += t; } });
    } catch (errore) {
      risultato.textContent = errore.message;
    }
  }));
  return scheda(null, contenuto);
}

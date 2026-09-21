// Sezione Impostazioni: provider, modello, chiave API, endpoint e verifica.
// La chiave resta solo in localStorage; da qui si può cancellare in un clic.

import { aggiornaStato } from '../stato.js';
import { PROVIDER_DISPONIBILI, providerDaImpostazioni } from '../ai/provider.js';
import { elemento, scheda, pulsante, campo, selettore } from '../ui/componenti.js';

export function renderImpostazioni(contenitore, stato) {
  // Copia locale: si salva su localStorage solo con il pulsante "Salva",
  // così la digitazione della chiave non provoca un ridisegno a ogni tasto.
  const ai = { ...stato.ai };

  contenitore.append(elemento('h1', [], 'Impostazioni'));
  contenitore.append(elemento('p', ['sottotitolo'],
    'Configura il provider dell\'agente AI. Senza chiave il resto del sito funziona comunque.'));

  contenitore.append(schedaTema(stato));
  contenitore.append(schedaAgente(ai));
  contenitore.append(schedaPrivacy());
  contenitore.append(schedaRipristino());
}

function schedaTema(stato) {
  return scheda('Tema', elemento('p', [],
    `Tema attuale: ${stato.tema === 'scuro' ? 'scuro' : 'chiaro'}. Usa il pulsante "Tema" in alto per cambiarlo.`));
}

function schedaAgente(ai) {
  const contenuto = elemento('div');

  const providerIniziale = PROVIDER_DISPONIBILI.find((p) => p.chiave === ai.provider) ?? PROVIDER_DISPONIBILI[0];
  if (!ai.endpoint) ai.endpoint = providerIniziale.endpointPredefinito;
  if (!ai.modello && providerIniziale.modelli.length > 0) ai.modello = providerIniziale.modelli[0];

  contenuto.append(selettore({
    id: 'ai-provider',
    etichetta: 'Provider',
    opzioni: PROVIDER_DISPONIBILI.map((p) => ({ testo: p.nome, valore: p.chiave })),
    valore: ai.provider,
    onChange: (valore) => {
      ai.provider = valore;
      const scelto = PROVIDER_DISPONIBILI.find((p) => p.chiave === valore);
      ai.endpoint = scelto.endpointPredefinito;
      ai.modello = scelto.modelli[0] ?? '';
      aggiornaStato({ ai });
    },
  }));

  const providerCorrente = PROVIDER_DISPONIBILI.find((p) => p.chiave === ai.provider);
  if (providerCorrente.modelli.length > 0) {
    contenuto.append(selettore({
      id: 'ai-modello',
      etichetta: 'Modello',
      opzioni: providerCorrente.modelli,
      valore: ai.modello,
      onChange: (valore) => { ai.modello = valore; },
    }));
  } else {
    contenuto.append(campo({
      id: 'ai-modello', etichetta: 'Modello', valore: ai.modello,
      onChange: (valore) => { ai.modello = valore; },
    }));
  }

  contenuto.append(campo({
    id: 'ai-endpoint', etichetta: 'Endpoint (URL base)', valore: ai.endpoint,
    onChange: (valore) => { ai.endpoint = valore; },
  }));

  const chiave = campo({
    id: 'ai-chiave', etichetta: 'Chiave API', tipo: 'password', valore: ai.chiave,
    onChange: (valore) => { ai.chiave = valore; },
  });
  contenuto.append(chiave);

  const esito = elemento('p', ['esito'], '');

  const salva = pulsante('Salva', [], () => {
    aggiornaStato({ ai });
    esito.textContent = 'Impostazioni salvate.';
    esito.className = 'esito ok';
  });

  const verifica = pulsante('Verifica connessione', ['secondario'], async () => {
    esito.textContent = 'Verifica in corso…';
    esito.className = 'esito';
    try {
      const provider = providerDaImpostazioni(ai);
      const risultato = await provider.verificaConnessione();
      esito.textContent = risultato.messaggio;
      esito.className = `esito ${risultato.ok ? 'ok' : 'ko'}`;
    } catch (errore) {
      esito.textContent = errore.message;
      esito.className = 'esito ko';
    }
  });

  const cancella = pulsante('Cancella chiave', ['secondario'], () => {
    ai.chiave = '';
    aggiornaStato({ ai });
    esito.textContent = 'Chiave cancellata.';
    esito.className = 'esito ok';
  });

  const riga = elemento('div', ['riga-pulsanti']);
  riga.append(salva, verifica, cancella);
  contenuto.append(riga, esito);

  return scheda('Agente AI', contenuto);
}

function schedaPrivacy() {
  return scheda('Privacy', elemento('p', ['avviso'],
    'Nessun dato lascia il browser, con una sola eccezione: il contesto (profilo, portafoglio e ultima simulazione) viene inviato al provider AI che scegli, solo quando usi una funzione dell\'agente. La chiave API è salvata esclusivamente nel tuo browser e non compare mai nel repository.'));
}

function schedaRipristino() {
  const contenuto = elemento('div');
  contenuto.append(elemento('p', ['avviso'],
    'Cancella il profilo, le risposte del percorso e la simulazione salvata. La chiave e il provider restano.'));
  contenuto.append(pulsante('Azzera dati', ['secondario'], () => aggiornaStato({
    profilo: null, rispostePercorso: null, simulazione: null, portafoglio: null,
  })));
  return scheda('Ripristino', contenuto);
}

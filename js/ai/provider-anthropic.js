// Provider per l'API Anthropic (Claude): endpoint /v1/messages.
// Richiede gli header anthropic-version e anthropic-dangerous-direct-browser-access,
// quest'ultimo necessario per le chiamate dirette dal browser.

import {
  consumaSse, chunkDaRisposta, erroreDaRisposta, eseguiVerifica,
} from './provider.js';

const MODELLO_DEFAULT = 'claude-3-5-sonnet-latest';
const VERSIONE_API = '2023-06-01';

export function creaProviderAnthropic(config) {
  const baseUrl = (config.endpoint || 'https://api.anthropic.com/v1').replace(/\/+$/, '');
  const modello = config.modello || MODELLO_DEFAULT;
  const richiedi = config.fetchImpl ?? fetch;

  async function chat(messaggi, opzioni = {}) {
    // Anthropic separa il messaggio di sistema dai messaggi della conversazione.
    const sistema = messaggi
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n');
    const conversazione = messaggi.filter((m) => m.role !== 'system');

    let risposta;
    try {
      risposta = await richiedi(`${baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.chiave,
          'anthropic-version': VERSIONE_API,
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: modello,
          max_tokens: 1024,
          system: sistema,
          messages: conversazione,
          stream: true,
        }),
        signal: opzioni.signal,
      });
    } catch (errore) {
      if (errore?.name === 'AbortError') throw errore;
      throw erroreRete(errore);
    }

    if (!risposta.ok) throw await erroreDaRisposta(risposta);

    return consumaSse(
      chunkDaRisposta(risposta),
      estraiTesto,
      opzioni.onToken,
      opzioni.signal,
    );
  }

  return {
    chat,
    async verificaConnessione() {
      return eseguiVerifica(() => chat([{ role: 'user', content: 'ping' }], {}));
    },
  };
}

// Nello streaming Anthropic il testo arriva nei blocchi di tipo
// content_block_delta, dentro delta.text.
function estraiTesto(evento) {
  if (evento?.type !== 'content_block_delta') return '';
  return evento?.delta?.text ?? '';
}

function erroreRete(originale) {
  const errore = new Error(
    'Impossibile contattare il provider: controlla la connessione a internet.');
  errore.cause = originale;
  return errore;
}

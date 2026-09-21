// Provider per il formato "chat completions": OpenAI, DeepSeek e qualunque
// endpoint compatibile (Groq, OpenRouter, Ollama locale) inserito dall'utente.
// Parametrizzato su URL base, modello e chiave.

import {
  consumaSse, chunkDaRisposta, erroreDaRisposta, eseguiVerifica,
} from './provider.js';

const MODELLO_DEFAULT = 'gpt-4o-mini';

export function creaProviderOpenAI(config) {
  const baseUrl = (config.endpoint || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const modello = config.modello || MODELLO_DEFAULT;
  const richiedi = config.fetchImpl ?? fetch;

  async function chat(messaggi, opzioni = {}) {
    let risposta;
    try {
      risposta = await richiedi(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.chiave}`,
        },
        body: JSON.stringify({ model: modello, messages: messaggi, stream: true }),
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

// Estrae il frammento di testo da un evento dello streaming OpenAI.
function estraiTesto(evento) {
  return evento?.choices?.[0]?.delta?.content ?? '';
}

function erroreRete(originale) {
  const errore = new Error(
    'Impossibile contattare il provider: controlla la connessione a internet.');
  errore.cause = originale;
  return errore;
}

// Strato provider dell'agente AI: interfaccia comune, registro ed helper
// condivisi. I singoli provider implementano il formato di una casa diversa,
// ma espongono tutti la stessa forma:
//   creaProvider(config) -> { chat(messaggi, opzioni), verificaConnessione() }
// `opzioni` può contenere `onToken` (streaming) e `signal` (annullamento).

import { creaProviderOpenAI } from './provider-openai.js';
import { creaProviderAnthropic } from './provider-anthropic.js';

const REGISTRO = new Map();

// Provider conosciuti: usati dall'interfaccia per popolare le scelte.
export const PROVIDER_DISPONIBILI = [
  {
    chiave: 'openai',
    nome: 'OpenAI',
    endpointPredefinito: 'https://api.openai.com/v1',
    modelli: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'],
  },
  {
    chiave: 'deepseek',
    nome: 'DeepSeek',
    endpointPredefinito: 'https://api.deepseek.com/v1',
    modelli: ['deepseek-chat', 'deepseek-reasoner'],
  },
  {
    chiave: 'anthropic',
    nome: 'Anthropic (Claude)',
    endpointPredefinito: 'https://api.anthropic.com/v1',
    modelli: ['claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest'],
  },
  {
    chiave: 'compatibile',
    nome: 'Endpoint compatibile (Groq, OpenRouter, Ollama…)',
    endpointPredefinito: '',
    modelli: [],
  },
];

export function registraProvider(chiave, factory) {
  REGISTRO.set(chiave, factory);
}

export function creaProvider(config) {
  if (!config?.provider) throw new Error('Provider non specificato.');
  const factory = REGISTRO.get(config.provider);
  if (!factory) throw new Error(`Provider sconosciuto: ${config.provider}.`);
  if (!config.chiave && config.provider !== 'compatibile') {
    throw new Error('Chiave API mancante: inseriscila nelle impostazioni.');
  }
  return factory(config);
}

// Interpreta una singola riga di un flusso SSE. Le righe utili iniziano con
// "data:"; la sentinella "[DONE]" e le righe vuote non producono eventi.
export function interpretaRigaSse(riga) {
  if (typeof riga !== 'string' || !riga.startsWith('data:')) return null;
  const corpo = riga.slice(5).trim();
  if (corpo === '' || corpo === '[DONE]') return null;
  try {
    return JSON.parse(corpo);
  } catch {
    return null;
  }
}

// Trasforma il corpo di una risposta fetch in un iteratore asincrono di
// stringhe, compatibile con consumaSse.
export async function* chunkDaRisposta(risposta) {
  if (!risposta.body?.getReader) {
    yield await risposta.text();
    return;
  }
  const lettore = risposta.body.getReader();
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { done, value } = await lettore.read();
      if (done) break;
      yield decoder.decode(value, { stream: true });
    }
  } finally {
    lettore.releaseLock?.();
  }
}

// Consuma un flusso SSE: ricompone le righe spezzate fra un chunk e l'altro,
// estrae il token con `estrai` e lo passa a `onToken`. Restituisce il testo
// completo.
export async function consumaSse(chunkIterabile, estrai, onToken, signal) {
  let buffer = '';
  let completo = '';

  const elabora = (riga) => {
    const evento = interpretaRigaSse(riga);
    if (!evento) return;
    const token = estrai(evento);
    if (token) {
      completo += token;
      onToken?.(token);
    }
  };

  for await (const chunk of chunkIterabile) {
    if (signal?.aborted) throw new DOMException('Richiesta annullata', 'AbortError');
    buffer += chunk;
    const righe = buffer.split('\n');
    buffer = righe.pop();
    for (const riga of righe) elabora(riga);
  }
  if (buffer) elabora(buffer);

  return completo;
}

// Trasforma lo stato HTTP e il corpo di una risposta in un errore con un
// messaggio italiano comprensibile.
export async function erroreDaRisposta(risposta) {
  let dettaglio = '';
  try {
    dettaglio = await risposta.text();
  } catch {
    dettaglio = '';
  }
  const errore = new Error(mappaErrore(risposta.status, dettaglio));
  errore.providerMessage = true;
  return errore;
}

// Mappa gli errori più comuni. Il corpo del provider può contenere una
// spiegazione utile, ma non va mostrato grezzo all'utente.
export function mappaErrore(stato, dettaglio = '') {
  switch (stato) {
    case 401:
    case 403:
      return 'Chiave API non valida o non autorizzata. Controllala nelle impostazioni.';
    case 402:
      return 'Credito esaurito presso il provider. Ricarica o cambia provider.';
    case 404:
      return 'Indirizzo del servizio non trovato: verifica l\'endpoint e il modello.';
    case 429:
      return 'Troppe richieste in poco tempo (limite di frequenza). Attendi qualche secondo e riprova.';
    case 500:
    case 502:
    case 503:
    case 504:
      return 'Il servizio del provider non è raggiungibile in questo momento. Riprova più tardi.';
    default:
      if (stato >= 400 && stato < 500) {
        return `Richiesta rifiutata dal provider (errore ${stato}).`;
      }
      if (stato >= 500) {
        return 'Il provider ha restituito un errore. Riprova più tardi.';
      }
      return `Errore inatteso (${stato}).`;
  }
}

// Converte un'eccezione di rete in un messaggio comprensibile.
export function mappaEccezione(errore) {
  if (errore?.name === 'AbortError') return 'Richiesta annullata.';
  return 'Impossibile contattare il provider: controlla la connessione a internet.';
}

// Costruisce un provider a partire dall'oggetto impostazioni dell'utente.
export function providerDaImpostazioni(ai) {
  return creaProvider({
    provider: ai.provider,
    chiave: ai.chiave,
    modello: ai.modello,
    endpoint: ai.endpoint,
  });
}

// Esegue una richiesta di verifica usando lo stesso trasporto del provider:
// invia un messaggio minimo e considera riuscita la connessione se arriva
// una risposta senza errori.
export async function eseguiVerifica(chiedi) {
  try {
    await chiedi('ping');
    return { ok: true, messaggio: 'Connessione riuscita: la chiave funziona.' };
  } catch (errore) {
    const messaggio = errore?.providerMessage
      ? errore.message
      : mappaEccezione(errore);
    return { ok: false, messaggio };
  }
}

// La registrazione avviene dopo l'inizializzazione del registro, così i moduli
// dei provider (importati in cima) possono importare gli helper senza cicli
// di inizializzazione.
registraProvider('openai', creaProviderOpenAI);
registraProvider('deepseek', creaProviderOpenAI);
registraProvider('compatibile', creaProviderOpenAI);
registraProvider('anthropic', creaProviderAnthropic);

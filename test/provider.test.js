import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  creaProvider, interpretaRigaSse, consumaSse, mappaErrore, PROVIDER_DISPONIBILI,
} from '../js/ai/provider.js';

// Costruisce una risposta fetch finta con un corpo a flusso.
function rispostaStream(chunks, { ok = true, status = 200 } = {}) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const c of chunks) controller.enqueue(encoder.encode(c));
      controller.close();
    },
  });
  return {
    ok,
    status,
    body: stream,
    async text() {
      return chunks.join('');
    },
  };
}

// Costruisce un fetch finto che registra le chiamate e restituisce la risposta.
function fetchFinto(risposta) {
  const chiamate = [];
  return {
    chiamate,
    fetchImpl: async (url, opzioni) => {
      chiamate.push({ url, opzioni });
      return risposta;
    },
  };
}

test('interpretaRigaSse legge solo le righe data utili', () => {
  assert.deepEqual(interpretaRigaSse('data: {"a":1}'), { a: 1 });
  assert.equal(interpretaRigaSse('data: [DONE]'), null);
  assert.equal(interpretaRigaSse('event: ping'), null);
  assert.equal(interpretaRigaSse(''), null);
  assert.equal(interpretaRigaSse('data: non-json'), null);
});

test('consumaSse ricompone le righe spezzate fra i chunk', async () => {
  // Il flusso è spezzato a metà di una riga e di un token.
  const chunks = [
    'data: {"t":"Cia',
    'o"}\ndata: {"t":" mon',
    'do"}\n\ndata: [DONE]\n',
  ];
  const token = [];
  const completo = await consumaSse(
    chunks,
    (e) => e.t,
    (t) => token.push(t),
  );
  assert.equal(completo, 'Ciao mondo');
  assert.deepEqual(token, ['Ciao', ' mondo']);
});

test('mappaErrore traduce gli stati in messaggi italiani', () => {
  assert.match(mappaErrore(401), /chiave api/i);
  assert.match(mappaErrore(403), /chiave api/i);
  assert.match(mappaErrore(402), /credito/i);
  assert.match(mappaErrore(429), /limite di frequenza/i);
  assert.match(mappaErrore(503), /raggiungibile/i);
  assert.match(mappaErrore(418), /rifiutata/i);
});

test('creaProvider rifiuta i provider sconosciuti e le chiavi mancanti', () => {
  assert.throws(() => creaProvider({ provider: 'inesistente', chiave: 'x' }), /sconosciuto/i);
  assert.throws(() => creaProvider({ provider: 'openai' }), /chiave api mancante/i);
});

test('ogni provider dichiarato nel registro e disponibile', () => {
  for (const provider of PROVIDER_DISPONIBILI) {
    const config = { provider: provider.chiave, chiave: 'test', fetchImpl: fetchFinto(rispostaStream([])).fetchImpl };
    if (provider.chiave !== 'compatibile') {
      assert.doesNotThrow(() => creaProvider(config), `${provider.chiave} non registrato`);
    }
  }
});

test('il provider OpenAI invia la richiesta giusta e trasmette i token', async () => {
  const finto = fetchFinto(rispostaStream([
    'data: {"choices":[{"delta":{"content":"Ciao"}}]}\n\n',
    'data: {"choices":[{"delta":{"content":" mondo"}}]}\n\n',
    'data: [DONE]\n\n',
  ]));
  const provider = creaProvider({
    provider: 'openai', chiave: 'sk-test',
    endpoint: 'https://api.openai.com/v1', modello: 'gpt-4o-mini',
    fetchImpl: finto.fetchImpl,
  });

  const token = [];
  const testo = await provider.chat([{ role: 'user', content: 'ciao' }], { onToken: (t) => token.push(t) });

  assert.equal(testo, 'Ciao mondo');
  assert.deepEqual(token, ['Ciao', ' mondo']);
  assert.equal(finto.chiamate[0].url, 'https://api.openai.com/v1/chat/completions');
  assert.equal(finto.chiamate[0].opzioni.headers.Authorization, 'Bearer sk-test');
  assert.ok(finto.chiamate[0].opzioni.body.includes('"stream":true'));
});

test('il provider Anthropic invia gli header richiesti e legge content_block_delta', async () => {
  const finto = fetchFinto(rispostaStream([
    'event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"text":"Ecco"}}\n\n',
    'event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"text":" la risposta"}}\n\n',
    'data: [DONE]\n\n',
  ]));
  const provider = creaProvider({
    provider: 'anthropic', chiave: 'sk-ant',
    fetchImpl: finto.fetchImpl,
  });

  const testo = await provider.chat([
    { role: 'system', content: 'Sei un tutor.' },
    { role: 'user', content: 'spiega' },
  ]);

  assert.equal(testo, 'Ecco la risposta');
  assert.equal(finto.chiamate[0].opzioni.headers['anthropic-version'], '2023-06-01');
  assert.equal(finto.chiamate[0].opzioni.headers['anthropic-dangerous-direct-browser-access'], 'true');
  assert.ok(finto.chiamate[0].opzioni.body.includes('"system":"Sei un tutor."'));
});

test('un errore 401 diventa un messaggio comprensibile', async () => {
  const finto = fetchFinto({
    ok: false, status: 401,
    async text() { return '{"error":"invalid api key"}'; },
  });
  const provider = creaProvider({ provider: 'openai', chiave: 'sbagliata', fetchImpl: finto.fetchImpl });
  await assert.rejects(
    () => provider.chat([{ role: 'user', content: 'ciao' }]),
    /chiave api non valida/i,
  );
});

test('un errore di rete diventa un messaggio comprensibile', async () => {
  const provider = creaProvider({
    provider: 'openai', chiave: 'x',
    fetchImpl: async () => { throw new TypeError('fetch failed'); },
  });
  await assert.rejects(
    () => provider.chat([{ role: 'user', content: 'ciao' }]),
    /connessione a internet/i,
  );
});

test('verificaConnessione segnala successo e fallimento', async () => {
  const ok = creaProvider({
    provider: 'openai', chiave: 'x',
    fetchImpl: fetchFinto(rispostaStream(['data: {"choices":[{"delta":{"content":"pong"}}]}\n\n'])).fetchImpl,
  });
  const esitoOk = await ok.verificaConnessione();
  assert.equal(esitoOk.ok, true);

  const ko = creaProvider({
    provider: 'openai', chiave: 'x',
    fetchImpl: async () => ({ ok: false, status: 429, async text() { return ''; } }),
  });
  const esitoKo = await ko.verificaConnessione();
  assert.equal(esitoKo.ok, false);
  assert.match(esitoKo.messaggio, /limite di frequenza/i);
});

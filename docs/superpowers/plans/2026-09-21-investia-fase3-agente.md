# InvestIA — Fase 3: agente AI — Piano di implementazione

**Goal:** Costruire lo strato provider AI e le quattro funzioni dell'agente
(tutor, audit, commento automatico, confronto strumenti), più le impostazioni
complete della chiave API.

**Spec:** `docs/superpowers/specs/2026-09-20-investia-design.md` §7 e §8
**Fase 1:** motore e dati (90 test). **Fase 2:** interfaccia (109 test).

## Global Constraints

- Nessuna build step, nessuna dipendenza, nessun CDN: `fetch` nativo del browser.
- Chiave API solo in `localStorage`, mai nel codice o nel repository.
- Chiamate dirette dal browser (CORS verificato in fase di specifica).
- Provider e funzioni sono puri/testabili sotto Node: nessun accesso al DOM;
  `fetch` viene iniettato nei test per simulare le risposte, senza rete reale.
- Errori riportati in italiano comprensibile.
- Il prompt di sistema vieta raccomandazioni di acquisto/vendita, previsioni di
  prezzo e consulenza fiscale personalizzata.
- Ogni task termina con un commit che finisce con:
  `Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>`

## Struttura dei file prodotti

| File | Responsabilità |
|---|---|
| `js/ai/provider.js` | Interfaccia comune, registro provider, parsing SSE, mappatura errori |
| `js/ai/provider-openai.js` | OpenAI, DeepSeek e endpoint compatibili (chat completions) |
| `js/ai/provider-anthropic.js` | Claude (`/v1/messages`) |
| `js/ai/contesto.js` | Costruzione del contesto (profilo, portafoglio, simulazione) |
| `js/ai/funzioni.js` | Tutor, audit, commento automatico, confronto strumenti |
| `js/sezioni/agente.js` | UI delle quattro funzioni (sostituisce il segnaposto) |
| `js/sezioni/impostazioni.js` | UI chiave API, provider, modello, verifica, cancellazione |
| `test/provider.test.js` | Parsing SSE e mappatura errori con risposte simulate |
| `test/contesto.test.js` | Il contesto include i dati e non la chiave |

## Ordine di lavoro

1. **Task 1 — Strato provider** (`provider.js`, `provider-openai.js`,
   `provider-anthropic.js` + test): interfaccia `creaProvider(config) ->
   { chat, verificaConnessione }`, streaming SSE, errori in italiano.
2. **Task 2 — Contesto** (`contesto.js` + test): costruzione del contesto dai
   dati dell'utente, senza mai includere la chiave.
3. **Task 3 — Le quattro funzioni** (`funzioni.js`): tutor, audit, commento
   automatico, confronto strumenti, tutte sopra lo strato provider.
4. **Task 4 — Impostazioni** (`impostazioni.js`): gestione completa della chiave.
5. **Task 5 — Sezione Agente** (`agente.js`): UI delle quattro funzioni.
6. **Task 6 — Verifica finale**: suite completa, nessun file sopra 300 righe,
   nessuna chiave nel codice, README aggiornato.

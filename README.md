# InvestIA

[![Offrimi un caffè](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/ialias)

![Stack](https://img.shields.io/badge/stack-HTML%20%2F%20JS%2C%20nessuna%20build-e34f26)
![Test](https://img.shields.io/badge/test-18-2a6e4e)
![Stato](https://img.shields.io/badge/stato-online-2a6e4e)

🌐 **Sito:** <https://ialias.github.io/InvestIA/>

Un simulatore didattico di investimento che spiega, senza vendere nulla, cosa
succede ai risparmi se restano fermi in banca, quali alternative esistono e
quanto rischio comportano. Simula scenari probabilistici, calcola il netto di
costi, tasse italiane e inflazione, e integra un agente AI che commenta e
confronta. Non produce raccomandazioni di acquisto: produce comprensione.

## Avvio in locale

Fai doppio click su `avvia.bat`, oppure da terminale:

```bash
python -m http.server 8123
```

poi apri http://localhost:8123/ nel browser. Serve solo i file: nessuna build,
nessuna installazione.

Il sito è una singola pagina con sette sezioni: Percorso guidato (cinque tappe
di profilazione), Simulatore (Monte Carlo interattivo con fan chart), Portafogli
modello, Catalogo ETF, Impara (enciclopedia), Agente AI e Impostazioni.

## Test

```bash
npm test
```

Il comando esegue `node --test` su tutti i file di `test/`. Non serve installare
dipendenze: il motore usa solo JavaScript ES a moduli nativi.

Esiste anche un test end-to-end che apre la pagina in Chrome headless e simula
il percorso guidato dall'inizio alla fine:

```bash
npm run test:e2e
```

Serve Chrome (o Edge) installato; se non lo trova, il test viene saltato. Utile
per intercettare bug di interfaccia che i test sotto Node non vedono.

## Pubblicazione

Copia la cartella su un qualunque hosting statico (GitHub Pages, Netlify, un
server web). I percorsi sono relativi e non ci sono variabili d'ambiente.

## Chiave API e agente AI

La chiave per l'agente AI è inserita dall'utente nelle impostazioni e salvata
solo in `localStorage`, mai nel repository. Senza chiave il sito resta
pienamente utilizzabile: solo le funzioni AI sono disattivate.

Provider supportati: OpenAI, DeepSeek, Anthropic (Claude) e qualunque endpoint
compatibile con il formato OpenAI (Groq, OpenRouter, Ollama locale). Le quattro
funzioni dell'agente sono: tutor in chat, audit del portafoglio, commento
automatico della simulazione e confronto tra strumenti. L'agente spiega,
confronta e segnala i rischi; non formula raccomandazioni di acquisto o vendita,
nné previsioni di prezzo.

Nessun dato lascia il browser, con la sola eccezione del contesto (profilo,
portafoglio, ultima simulazione) inviato al provider scelto quando usi una
funzione dell'agente.

## Disclaimer

Strumento didattico e di simulazione, non consulenza finanziaria. I rendimenti
passati non predicono quelli futuri; le simulazioni sono scenari, non previsioni.

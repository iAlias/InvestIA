# InvestIA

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
modello, Catalogo ETF, Impara (enciclopedia), Agente AI e Impostazioni (queste
ultime due arrivano con la fase 3).

## Test

```bash
npm test
```

Il comando esegue `node --test` su tutti i file di `test/`. Non serve installare
dipendenze: il motore usa solo JavaScript ES a moduli nativi.

## Pubblicazione

Copia la cartella su un qualunque hosting statico (GitHub Pages, Netlify, un
server web). I percorsi sono relativi e non ci sono variabili d'ambiente.

## Chiave API

La chiave per l'agente AI è inserita dall'utente nelle impostazioni e salvata
solo in `localStorage`, mai nel repository. Senza chiave il sito resta
pienamente utilizzabile: solo le funzioni AI sono disattivate.

## Disclaimer

Strumento didattico e di simulazione, non consulenza finanziaria. I rendimenti
passati non predicono quelli futuri; le simulazioni sono scenari, non previsioni.

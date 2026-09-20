# InvestIA — Specifica di progetto

Data: 2026-09-20
Stato: approvata dal committente, pronta per il piano di implementazione

## 1. Obiettivo

Un sito che spieghi a una persona senza competenze finanziarie cosa succede ai
suoi risparmi se restano fermi in banca, quali alternative esistono, quanto
rischio comportano e cosa potrebbe ragionevolmente aspettarsi. Non produce
raccomandazioni di acquisto: produce comprensione.

Tre capacità distinguono InvestIA da un calcolatore di interesse composto:

1. simula scenari probabilistici invece di una curva liscia rassicurante;
2. calcola quanto resta al netto di costi, tasse italiane e inflazione;
3. integra un agente AI che commenta, confronta e verifica il portafoglio
   dell'utente.

## 2. Vincoli

| Vincolo | Conseguenza |
|---|---|
| Sito statico, nessun backend | Tutta la logica gira nel browser |
| Deve funzionare in locale e su hosting statico | Percorsi relativi, nessuna variabile d'ambiente |
| Nessuna build step, nessun `npm install` | JavaScript a moduli ES nativi, nessun transpiler |
| Nessuna dipendenza runtime da CDN | Grafici in SVG scritto a mano, nessuna libreria esterna |
| Chiave API fornita dall'utente | Salvata solo in `localStorage`, mai nel repository |
| Pubblico italiano | Fiscalità italiana, valuta EUR, ETF UCITS |

Verificato il 2026-09-20 con richieste preflight OPTIONS: `api.openai.com`,
`api.anthropic.com` e `api.deepseek.com` restituiscono tutti header CORS
permissivi, quindi le chiamate dirette dal browser sono possibili senza proxy.

## 3. Architettura

```
InvestIA/
├── index.html
├── avvia.bat
├── css/
│   └── stile.css
├── js/
│   ├── app.js                    router di sezione e stato globale
│   ├── stato.js                  stato utente + persistenza localStorage
│   ├── percorso/
│   │   ├── questionario.js       definizione delle 5 tappe
│   │   └── profilo.js            punteggio -> profilo di rischio
│   ├── motore/
│   │   ├── montecarlo.js         generazione scenari correlati
│   │   ├── backtest.js           rigioco su serie storiche
│   │   ├── fiscalita.js          TER, imposte, bollo, commissioni
│   │   └── portafogli.js         portafogli modello per profilo
│   ├── dati/
│   │   ├── asset-class.js        rendimenti attesi, volatilità, correlazioni
│   │   ├── etf.js                catalogo ETF
│   │   ├── serie-storiche.js     rendimenti annuali reali per il backtest
│   │   └── glossario.js          voci dell'enciclopedia
│   ├── ui/
│   │   ├── grafici.js            fan chart, torta, drawdown, confronto
│   │   ├── componenti.js         slider, schede, tooltip del glossario
│   │   └── formato.js            formattazione euro, percentuali, date
│   └── ai/
│       ├── provider.js           interfaccia comune + registro provider
│       ├── provider-openai.js    OpenAI, DeepSeek, endpoint compatibili
│       ├── provider-anthropic.js Claude
│       ├── contesto.js           costruzione del contesto per il modello
│       └── funzioni.js           tutor, audit, commento, confronto
├── test/
└── docs/superpowers/specs/
```

Regola di dimensione: nessun file supera circa 300 righe. Superarla è il
segnale che il file ha più di una responsabilità e va diviso.

Lo stato dell'utente (profilo, portafoglio, impostazioni AI) vive in un unico
oggetto in `stato.js`, serializzato in `localStorage`. Le sezioni si iscrivono
ai cambiamenti; nessun modulo scrive nel DOM di un altro modulo.

## 4. Percorso guidato

Cinque tappe, ognuna una schermata, con barra di avanzamento e possibilità di
tornare indietro. Nessun termine tecnico senza spiegazione immediata.

**Tappa 1 — Perché sei qui.** Quanto hai fermo sul conto e da quanti anni.
Output immediato: il potere d'acquisto già perso, calcolato sull'inflazione
italiana reale di quegli anni. È l'aggancio del percorso.

**Tappa 2 — Orizzonte temporale.** Fra quanto potrebbero servire quei soldi.
Determina più di ogni altro fattore quanto rischio è sostenibile.

**Tappa 3 — Tolleranza al rischio.** Scenari concreti in euro, non scale
astratte: "il tuo capitale passa da 10.000 a 6.500 €. Cosa fai?". Le risposte
descrivono comportamenti, non preferenze dichiarate.

**Tappa 4 — Capacità di rischio.** Fondo di emergenza, stabilità del reddito,
altri debiti. Separa il rischio che una persona *sopporta* da quello che si
*può permettere*: il profilo finale è il minore dei due.

**Tappa 5 — Il tuo profilo.** Da Prudente ad Aggressivo, con la motivazione
esplicita ("ti ho messo qui perché l'orizzonte è lungo ma non hai un fondo di
emergenza") e le conseguenze pratiche. Poi tre portafogli modello confrontabili.

L'utente può saltare il percorso e andare direttamente al simulatore libero.

## 5. Motore di simulazione

### 5.1 Monte Carlo

10.000 percorsi, passo annuale. Rendimenti log-normali per asset class, resi
correlati tramite decomposizione di Cholesky della matrice di correlazione.
Versamenti periodici (PAC) applicati a inizio periodo.

Output: percentili 10°, 25°, 50°, 75°, 90° per ogni anno, rappresentati come
fan chart. Il testo accompagna sempre il grafico: "nel caso tipico...", "in un
caso su dieci è andata peggio di così".

Il generatore pseudocasuale accetta un seed, così i test sono riproducibili.

Parametri iniziali (nominali annui, EUR) — **da validare in implementazione**
contro fonti citate nel codice (MSCI, UBS Global Investment Returns Yearbook,
dataset Damodaran):

| Asset class | Rendimento atteso | Volatilità |
|---|---|---|
| Azionario globale sviluppato | 7,0% | 15% |
| Azionario emergenti | 7,5% | 22% |
| Obbligazionario governativo EUR | 3,0% | 5% |
| Obbligazionario globale coperto | 3,0% | 4% |
| Monetario EUR | 2,0% | 1% |
| Oro | 4,5% | 16% |
| Inflazione italiana | 2,0% | 1,5% |

Le correlazioni sono definite in una matrice esplicita nello stesso file, con
la fonte accanto. Ogni numero visibile all'utente deve essere tracciabile a una
fonte nel codice.

### 5.2 Backtest storico

Serie di rendimenti annuali reali dal 1970 a oggi per azionario globale,
azionario USA, obbligazionario governativo, monetario, oro e inflazione.

Funzioni: rigioco di un portafoglio su qualunque finestra temporale; ricerca
della finestra peggiore per quella durata; calcolo del massimo drawdown e degli
anni impiegati a recuperare.

Serve a rendere tangibile una cosa che le medie nascondono: "chi ha iniziato
nel 2000 ha visto il capitale scendere del 46% e ha recuperato in circa 6 anni".

### 5.3 Fiscalità e costi

Ogni simulazione mostra lordo e netto affiancati. Componenti:

- **TER** del prodotto, sottratto dal valore a ogni passo annuale della simulazione;
- **imposta sui redditi di capitale**: 26%, ridotta al 12,5% per titoli di
  Stato italiani e paesi white list, applicata pro quota sui portafogli misti;
- **imposta di bollo**: 0,2% annuo sul controvalore di fine anno;
- **commissioni broker**: profili configurabili (fissa per ordine, percentuale
  con minimo e massimo);
- **inflazione**: mostrata come potere d'acquisto reale, in parallelo al
  nominale.

Trattamento richiesto esplicitamente: differenza tra ETF **ad accumulazione** e
**a distribuzione**. Nel primo caso l'imposta è dovuta solo alla vendita e il
capitale non tassato continua a rendere; nel secondo i proventi sono tassati
ogni anno. Su orizzonti lunghi la differenza è rilevante e va mostrata come
confronto grafico dedicato, non come nota a piè di pagina.

Nota di correttezza da rispettare nel codice: per gli ETF armonizzati le
plusvalenze sono redditi di capitale mentre le minusvalenze sono redditi
diversi, quindi non compensabili tra loro. La simulazione non deve suggerire
una compensazione che la legge non consente.

## 6. Dati ed enciclopedia

**Catalogo ETF**: circa 25 prodotti UCITS realmente quotati e diffusi in
Italia, coprendo azionario globale, S&P 500, Europa, emergenti, obbligazionario
governativo e aggregato, monetario, oro e portafogli multi-asset pronti.
Per ciascuno: nome, ISIN, ticker, TER, politica dei proventi, metodo di
replica, valuta, dimensione del fondo, asset class di appartenenza.

Ogni ISIN e ogni TER va verificato da fonte al momento dell'inserimento. Un
dato finanziario inventato è peggio di un dato assente: il catalogo va costruito
verificando, non ricordando.

**Enciclopedia**: le voci del glossario sono agganciate ai termini nel testo.
Cliccando "TER" si apre la spiegazione nel punto in cui serve. Esiste anche un
indice completo per chi preferisce leggere tutto di seguito. Voci minime: ETF,
TER, ISIN, accumulazione e distribuzione, replica fisica e sintetica,
volatilità, drawdown, diversificazione, PAC, interesse composto, inflazione,
orizzonte temporale, obbligazione, azione, rischio valuta, rischio emittente,
capital gain, bollo titoli, spread denaro-lettera, UCITS.

## 7. Agente AI

### 7.1 Strato provider

Interfaccia comune:

```js
creaProvider(config) -> { chat(messaggi, opzioni), verificaConnessione() }
```

`opzioni` include `onToken` per lo streaming e `signal` per l'annullamento.

- `provider-openai.js` implementa il formato chat completions ed è
  parametrizzato su URL base e modello. Serve OpenAI, DeepSeek e qualunque
  endpoint compatibile inserito dall'utente (Groq, OpenRouter, Ollama locale).
- `provider-anthropic.js` implementa `/v1/messages` con gli header
  `anthropic-version` e `anthropic-dangerous-direct-browser-access`.

Entrambi consumano SSE e riportano gli errori in italiano comprensibile:
chiave non valida, credito esaurito, limite di frequenza, rete assente.

### 7.2 Le quattro funzioni

**Tutor in chat.** Risponde a domande libere avendo in contesto il profilo, il
portafoglio e l'ultima simulazione dell'utente. Risponde sul caso specifico,
non in astratto.

**Audit del portafoglio.** L'utente inserisce cosa possiede o cosa sta per
comprare. L'analisi copre: sovrapposizione tra fondi, costo complessivo
ponderato, concentrazione geografica e settoriale, coerenza con il profilo
dichiarato, presenza di prodotti ridondanti. Output strutturato con criticità
ordinate per gravità.

Le metriche calcolabili (costo medio ponderato, peso per asset class,
sovrapposizione fra indici noti) sono calcolate in JavaScript e passate al
modello come dati. Il modello interpreta e spiega, non fa aritmetica.

**Commento automatico.** Dopo ogni simulazione, una lettura in italiano
semplice dei risultati: cosa significano, cosa può andare storto, cosa
osservare. Appare sotto il grafico senza essere richiesto, se la chiave è
configurata.

**Confronto tra strumenti.** Due o più prodotti selezionati dal catalogo: cosa
comprano davvero, differenze di costo, di rischio, di trattamento fiscale, in
quali situazioni ha senso l'uno o l'altro.

### 7.3 Limiti dell'agente

Il prompt di sistema stabilisce che l'agente spiega, confronta, segnala rischi e
incoerenze, e dichiara quando non sa. Non formula raccomandazioni di acquisto o
vendita, non fornisce previsioni di prezzo, non dà consulenza fiscale
personalizzata. Il motivo è tecnico prima che prudenziale: il modello non ha
accesso a prezzi aggiornati né alla situazione patrimoniale completa
dell'utente, quindi un segnale operativo sarebbe formulato su basi che non ha.

Quando una domanda esce dal perimetro, l'agente lo dice e riporta l'utente a
ciò che il tool può mostrare.

## 8. Chiave API e sicurezza

La chiave è inserita dall'utente nelle impostazioni e salvata esclusivamente in
`localStorage`. Non compare mai nel codice sorgente, quindi il sito può essere
pubblicato senza esporre nulla. Le impostazioni offrono selezione del provider e
del modello, campo per endpoint personalizzato, pulsante di verifica della
connessione e cancellazione immediata della chiave.

Senza chiave configurata il sito resta pienamente utilizzabile: percorso,
simulazioni, backtest, catalogo ed enciclopedia funzionano. Solo le quattro
funzioni AI risultano disattivate, con spiegazione del perché.

Nessun dato dell'utente lascia il browser, con l'unica eccezione del contesto
inviato al provider AI scelto — circostanza dichiarata esplicitamente nella
schermata impostazioni.

In fondo a ogni pagina, un disclaimer permanente e sobrio: strumento didattico e
di simulazione, non consulenza finanziaria; i rendimenti passati non predicono
quelli futuri; le simulazioni sono scenari, non previsioni.

## 9. Interfaccia

Una sola pagina con sezioni alternate: Percorso, Simulatore, Portafogli,
Catalogo, Impara, Agente AI, Impostazioni.

Principi: numeri grandi e leggibili con la spiegazione accanto; ogni termine
tecnico cliccabile; nessun rosso allarmistico sui cali, che sono normali e
vanno presentati come tali; grafici che funzionano anche senza colore, perché
l'informazione non deve dipendere solo dalla tinta; tema chiaro e scuro; layout
utilizzabile da telefono.

Grafici previsti, tutti in SVG generato a runtime: fan chart dei percentili,
composizione del portafoglio, curva di drawdown storico, confronto tra
portafogli, confronto accumulazione contro distribuzione.

## 10. Test

`node --test` sulla cartella `test/`, senza dipendenze da installare.

Coperti obbligatoriamente:

- `fiscalita.js` — ogni imposta verificata contro casi calcolati a mano,
  inclusi portafogli misti con aliquote diverse e il caso della minusvalenza
  non compensabile;
- `montecarlo.js` — con seed fisso: riproducibilità, ordinamento dei
  percentili, media dei percorsi coerente con il rendimento atteso entro
  tolleranza statistica, correlazioni realizzate vicine a quelle richieste;
- `backtest.js` — rendimenti di finestre storiche note, corretto calcolo di
  drawdown e tempo di recupero;
- `profilo.js` — il profilo è sempre il minore fra tolleranza e capacità;
- `provider.js` — parsing dello streaming SSE e mappatura degli errori, con
  risposte simulate, senza chiamate di rete reali.

La parte visiva si verifica nel browser durante lo sviluppo.

## 11. Fuori scope

Nessuna autenticazione, nessun collegamento a conti o broker reali, nessun
prezzo in tempo reale, nessuna funzione di trading, nessuna raccomandazione
personalizzata, nessun tracciamento dell'utente.

## 12. Ordine di costruzione

1. Impalcatura: `index.html`, stile, router, stato, `avvia.bat`.
2. Dati: asset class, serie storiche, catalogo ETF, glossario.
3. Motore: fiscalità, Monte Carlo, backtest, portafogli modello, con i test.
4. Grafici SVG.
5. Simulatore interattivo.
6. Percorso guidato e profilazione.
7. Catalogo ed enciclopedia.
8. Strato provider AI e impostazioni.
9. Le quattro funzioni dell'agente.
10. Rifinitura: tema scuro, mobile, accessibilità, disclaimer, README.

Ogni fase produce qualcosa di funzionante e verificabile prima della successiva.

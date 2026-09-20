# InvestIA — Fase 1: motore di calcolo e dati — Piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Costruire e testare tutta la logica di calcolo di InvestIA — generazione di scenari, fiscalità italiana, backtest storico, portafogli modello e dati di riferimento — senza alcuna interfaccia grafica.

**Architecture:** Moduli JavaScript ES puri, senza dipendenze e senza accesso al DOM, eseguibili sia nel browser sia sotto Node. Ogni modulo esporta funzioni pure e deterministiche: la casualità entra solo attraverso un generatore con seed passato come argomento, il che rende ogni simulazione riproducibile nei test. I dati di riferimento sono separati dagli algoritmi che li consumano.

**Tech Stack:** JavaScript ES2022 a moduli nativi, `node --test` come test runner (incluso in Node 22, nessuna installazione), nessuna libreria di terze parti.

**Spec:** `docs/superpowers/specs/2026-09-20-investia-design.md`

## Global Constraints

- Nessuna dipendenza esterna: `package.json` non ha e non avrà `dependencies` né `devDependencies`.
- `package.json` dichiara `"type": "module"`; tutti i file usano `import`/`export`, mai `require`.
- Nessun modulo della fase 1 tocca `document`, `window` o `localStorage`: deve girare sotto Node.
- Nessun file supera le 300 righe. Se un file le supera, va diviso prima di proseguire.
- Nomi di funzioni, variabili e commenti in italiano; termini tecnici consolidati (`cholesky`, `seed`, `TER`, `ISIN`, `drawdown`) restano nella forma originale.
- Ogni costante numerica di natura finanziaria porta accanto un commento con la fonte e la data di consultazione.
- I valori monetari sono in euro come `number`; nessun arrotondamento intermedio, si arrotonda solo alla presentazione.
- Aliquote fiscali italiane: 26% sui redditi di capitale ordinari, 12,5% su titoli di Stato italiani e white list, 0,2% annuo di imposta di bollo.
- Ogni task termina con un commit il cui messaggio finisce con la riga:
  `Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>`

---

## Struttura dei file prodotti da questa fase

| File | Responsabilità |
|---|---|
| `package.json` | Dichiara il progetto come modulo ES e definisce lo script di test |
| `avvia.bat` | Avvia il server locale e apre il browser |
| `js/ui/formato.js` | Formattazione di euro, percentuali e numeri grandi |
| `js/motore/casuale.js` | Generatore pseudocasuale con seed e variabili normali |
| `js/motore/cholesky.js` | Decomposizione di Cholesky e campionamento correlato |
| `js/dati/asset-class.js` | Rendimenti attesi, volatilità e matrice di correlazione |
| `js/motore/fiscalita.js` | TER, imposte, bollo, commissioni |
| `js/motore/montecarlo.js` | Simulazione degli scenari e calcolo dei percentili |
| `js/motore/proventi.js` | Confronto fiscale fra accumulazione e distribuzione |
| `js/dati/serie-storiche.js` | Rendimenti annuali reali per il backtest |
| `js/motore/backtest.js` | Rigioco storico, drawdown, tempo di recupero |
| `js/motore/portafogli.js` | Portafogli modello per profilo di rischio |
| `js/dati/etf.js` | Catalogo ETF con ISIN, TER e caratteristiche |
| `test/*.test.js` | Un file di test per ogni modulo sopra |

---

### Task 1: Impalcatura del progetto e modulo di formattazione

**Files:**
- Create: `package.json`
- Create: `avvia.bat`
- Create: `js/ui/formato.js`
- Test: `test/formato.test.js`

**Interfaces:**
- Consumes: niente, è il primo task.
- Produces: `formattaEuro(valore, decimali = 0) -> string`, `formattaPercentuale(frazione, decimali = 1) -> string`, `formattaCompatto(valore) -> string`. Tutte le fasi successive usano queste funzioni per ogni numero mostrato all'utente.

- [ ] **Step 1: Creare `package.json`**

```json
{
  "name": "investia",
  "version": "0.1.0",
  "description": "Simulatore didattico di investimento con agente AI",
  "type": "module",
  "private": true,
  "scripts": {
    "test": "node --test test/"
  }
}
```

- [ ] **Step 2: Creare `avvia.bat`**

```bat
@echo off
REM Avvia InvestIA in locale: serve i file e apre il browser.
cd /d "%~dp0"
start "" http://localhost:8123/
python -m http.server 8123
```

- [ ] **Step 3: Scrivere il test che fallisce**

Creare `test/formato.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formattaEuro, formattaPercentuale, formattaCompatto } from '../js/ui/formato.js';

test('formattaEuro usa le convenzioni italiane e nessun decimale di default', () => {
  assert.equal(formattaEuro(1234567), '1.234.567 €');
  assert.equal(formattaEuro(0), '0 €');
});

test('formattaEuro mostra i decimali quando richiesti', () => {
  assert.equal(formattaEuro(1234.5, 2), '1.234,50 €');
});

test('formattaEuro gestisce i valori negativi', () => {
  assert.equal(formattaEuro(-2500), '-2.500 €');
});

test('formattaPercentuale converte la frazione in percentuale', () => {
  assert.equal(formattaPercentuale(0.07), '7,0%');
  assert.equal(formattaPercentuale(0.0022, 2), '0,22%');
});

test('formattaCompatto abbrevia le migliaia e i milioni', () => {
  assert.equal(formattaCompatto(950), '950');
  assert.equal(formattaCompatto(12500), '12,5 mila');
  assert.equal(formattaCompatto(3400000), '3,4 mln');
});
```

- [ ] **Step 4: Eseguire il test e verificare che fallisca**

Run: `node --test test/formato.test.js`
Expected: FAIL — il modulo `../js/ui/formato.js` non esiste.

- [ ] **Step 5: Scrivere l'implementazione minima**

Creare `js/ui/formato.js`:

```js
// Formattazione dei numeri secondo le convenzioni italiane.
// Separatore delle migliaia: punto. Separatore decimale: virgola.

const LOCALE = 'it-IT';

export function formattaEuro(valore, decimali = 0) {
  const numero = new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: decimali,
    maximumFractionDigits: decimali,
  }).format(valore);
  return `${numero} €`;
}

export function formattaPercentuale(frazione, decimali = 1) {
  const numero = new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: decimali,
    maximumFractionDigits: decimali,
  }).format(frazione * 100);
  return `${numero}%`;
}

export function formattaCompatto(valore) {
  const assoluto = Math.abs(valore);
  if (assoluto >= 1_000_000) {
    return `${formattaNumero(valore / 1_000_000, 1)} mln`;
  }
  if (assoluto >= 10_000) {
    return `${formattaNumero(valore / 1000, 1)} mila`;
  }
  return formattaNumero(valore, 0);
}

function formattaNumero(valore, decimali) {
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: decimali,
    maximumFractionDigits: decimali,
  }).format(valore);
}
```

- [ ] **Step 6: Eseguire i test e verificare che passino**

Run: `node --test test/formato.test.js`
Expected: PASS, 5 test superati.

Nota: `Intl` in Node produce lo spazio normale o lo spazio unificatore a seconda della versione. Se un'asserzione fallisce solo per il tipo di spazio, normalizzare nel test con `.replace(/ /g, ' ')` anziché cambiare l'implementazione.

- [ ] **Step 7: Commit**

```bash
git add package.json avvia.bat js/ui/formato.js test/formato.test.js
git commit -m "Impalcatura del progetto e formattazione numerica italiana

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 2: Generatore pseudocasuale riproducibile

**Files:**
- Create: `js/motore/casuale.js`
- Test: `test/casuale.test.js`

**Interfaces:**
- Consumes: niente.
- Produces: `creaGeneratore(seed) -> () => number` (uniforme in [0,1)), `creaNormale(generatore) -> () => number` (normale standard). Il Monte Carlo e il campionamento correlato dipendono da entrambe.

- [ ] **Step 1: Scrivere il test che fallisce**

Creare `test/casuale.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creaGeneratore, creaNormale } from '../js/motore/casuale.js';

test('lo stesso seed produce la stessa sequenza', () => {
  const a = creaGeneratore(42);
  const b = creaGeneratore(42);
  for (let i = 0; i < 100; i++) {
    assert.equal(a(), b());
  }
});

test('seed diversi producono sequenze diverse', () => {
  const a = creaGeneratore(1);
  const b = creaGeneratore(2);
  assert.notEqual(a(), b());
});

test('i valori uniformi stanno in [0,1)', () => {
  const rnd = creaGeneratore(7);
  for (let i = 0; i < 10000; i++) {
    const v = rnd();
    assert.ok(v >= 0 && v < 1, `valore fuori intervallo: ${v}`);
  }
});

test('la media dei valori uniformi tende a 0,5', () => {
  const rnd = creaGeneratore(99);
  let somma = 0;
  const n = 100000;
  for (let i = 0; i < n; i++) somma += rnd();
  assert.ok(Math.abs(somma / n - 0.5) < 0.01);
});

test('la normale standard ha media circa 0 e deviazione circa 1', () => {
  const normale = creaNormale(creaGeneratore(2024));
  const n = 200000;
  let somma = 0;
  let sommaQuadrati = 0;
  for (let i = 0; i < n; i++) {
    const z = normale();
    somma += z;
    sommaQuadrati += z * z;
  }
  const media = somma / n;
  const varianza = sommaQuadrati / n - media * media;
  assert.ok(Math.abs(media) < 0.02, `media = ${media}`);
  assert.ok(Math.abs(Math.sqrt(varianza) - 1) < 0.02, `sd = ${Math.sqrt(varianza)}`);
});
```

- [ ] **Step 2: Eseguire il test e verificare che fallisca**

Run: `node --test test/casuale.test.js`
Expected: FAIL — modulo inesistente.

- [ ] **Step 3: Scrivere l'implementazione**

Creare `js/motore/casuale.js`:

```js
// Generatore pseudocasuale con seed esplicito.
// Serve a rendere ogni simulazione riproducibile: gli stessi parametri e lo
// stesso seed devono dare sempre lo stesso risultato, altrimenti i test non
// possono verificare nulla e l'utente non può confrontare due scenari.

// Algoritmo mulberry32: periodo sufficiente per le nostre dimensioni
// (10.000 percorsi x 40 anni x 6 asset = 2,4 milioni di estrazioni),
// velocissimo e con stato di soli 32 bit.
export function creaGeneratore(seed) {
  let stato = seed >>> 0;
  return function generatore() {
    stato = (stato + 0x6d2b79f5) >>> 0;
    let t = stato;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Trasformazione di Box-Muller: da due uniformi si ricavano due normali
// indipendenti. La seconda viene conservata per la chiamata successiva.
export function creaNormale(generatore) {
  let riserva = null;
  return function normale() {
    if (riserva !== null) {
      const valore = riserva;
      riserva = null;
      return valore;
    }
    let u1 = 0;
    while (u1 === 0) u1 = generatore(); // il logaritmo di zero non esiste
    const u2 = generatore();
    const raggio = Math.sqrt(-2 * Math.log(u1));
    const angolo = 2 * Math.PI * u2;
    riserva = raggio * Math.sin(angolo);
    return raggio * Math.cos(angolo);
  };
}
```

- [ ] **Step 4: Eseguire i test e verificare che passino**

Run: `node --test test/casuale.test.js`
Expected: PASS, 5 test superati.

- [ ] **Step 5: Commit**

```bash
git add js/motore/casuale.js test/casuale.test.js
git commit -m "Generatore pseudocasuale con seed e variabili normali

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 3: Parametri delle asset class

**Files:**
- Create: `js/dati/asset-class.js`
- Test: `test/asset-class.test.js`

**Interfaces:**
- Consumes: niente.
- Produces: `ASSET_CLASS` (oggetto indicizzato per chiave, ogni voce ha `nome`, `rendimentoAtteso`, `volatilita`, `tipo`, `fonte`), `CHIAVI_ASSET` (array ordinato di chiavi), `MATRICE_CORRELAZIONE` (array bidimensionale nello stesso ordine di `CHIAVI_ASSET`).

Chiavi previste, in quest'ordine: `azionarioGlobale`, `azionarioEmergenti`, `obbligazionarioGovEur`, `obbligazionarioGlobaleCoperto`, `monetarioEur`, `oro`.

Il campo `tipo` vale `'azionario'`, `'obbligazionario'`, `'monetario'` o `'materiaPrima'`, e serve alla fiscalità per scegliere l'aliquota e ai portafogli per classificare l'allocazione.

- [ ] **Step 1: Verificare i parametri alle fonti**

Prima di scrivere il file, consultare e annotare:
- rendimenti e volatilità storiche di lungo periodo per azionario sviluppato ed emergenti (MSCI World e MSCI Emerging Markets, serie dal 1987 in poi);
- rendimenti dell'obbligazionario governativo area euro e del monetario;
- serie dell'oro (World Gold Council);
- inflazione italiana di lungo periodo (ISTAT).

I valori nella specifica sono un punto di partenza plausibile, non un dato verificato. Ogni numero che entra nel file porta nel commento la fonte e la data di consultazione. Se un valore verificato si discosta da quello in specifica, vince il valore verificato e lo si segnala nel messaggio di commit.

- [ ] **Step 2: Scrivere il test che fallisce**

Creare `test/asset-class.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ASSET_CLASS, CHIAVI_ASSET, MATRICE_CORRELAZIONE } from '../js/dati/asset-class.js';

const TIPI_AMMESSI = ['azionario', 'obbligazionario', 'monetario', 'materiaPrima'];

test('ogni asset class ha i campi richiesti e valori plausibili', () => {
  for (const chiave of CHIAVI_ASSET) {
    const voce = ASSET_CLASS[chiave];
    assert.ok(voce, `manca la voce ${chiave}`);
    assert.equal(typeof voce.nome, 'string');
    assert.ok(voce.nome.length > 0);
    assert.ok(TIPI_AMMESSI.includes(voce.tipo), `tipo non valido per ${chiave}`);
    assert.ok(voce.rendimentoAtteso > -0.05 && voce.rendimentoAtteso < 0.20,
      `rendimento implausibile per ${chiave}: ${voce.rendimentoAtteso}`);
    assert.ok(voce.volatilita > 0 && voce.volatilita < 0.50,
      `volatilita implausibile per ${chiave}: ${voce.volatilita}`);
    assert.ok(typeof voce.fonte === 'string' && voce.fonte.length > 0,
      `manca la fonte per ${chiave}`);
  }
});

test('un rischio maggiore corrisponde a un rendimento atteso maggiore', () => {
  assert.ok(ASSET_CLASS.azionarioGlobale.rendimentoAtteso > ASSET_CLASS.obbligazionarioGovEur.rendimentoAtteso);
  assert.ok(ASSET_CLASS.azionarioGlobale.volatilita > ASSET_CLASS.obbligazionarioGovEur.volatilita);
  assert.ok(ASSET_CLASS.obbligazionarioGovEur.volatilita > ASSET_CLASS.monetarioEur.volatilita);
});

test('la matrice di correlazione e quadrata e coerente con le chiavi', () => {
  assert.equal(MATRICE_CORRELAZIONE.length, CHIAVI_ASSET.length);
  for (const riga of MATRICE_CORRELAZIONE) {
    assert.equal(riga.length, CHIAVI_ASSET.length);
  }
});

test('la matrice di correlazione e simmetrica con diagonale unitaria', () => {
  const n = CHIAVI_ASSET.length;
  for (let i = 0; i < n; i++) {
    assert.equal(MATRICE_CORRELAZIONE[i][i], 1);
    for (let j = 0; j < n; j++) {
      assert.equal(MATRICE_CORRELAZIONE[i][j], MATRICE_CORRELAZIONE[j][i],
        `asimmetria fra ${CHIAVI_ASSET[i]} e ${CHIAVI_ASSET[j]}`);
      assert.ok(MATRICE_CORRELAZIONE[i][j] >= -1 && MATRICE_CORRELAZIONE[i][j] <= 1);
    }
  }
});
```

- [ ] **Step 3: Eseguire il test e verificare che fallisca**

Run: `node --test test/asset-class.test.js`
Expected: FAIL — modulo inesistente.

- [ ] **Step 4: Scrivere il file dei dati**

Creare `js/dati/asset-class.js` seguendo questa forma, con i valori verificati allo Step 1 e la fonte reale al posto del segnaposto testuale:

```js
// Parametri di lungo periodo per asset class, in euro, al lordo di costi e
// imposte. Rendimenti e volatilità sono nominali annui.
// Ogni voce cita la fonte da cui è stata ricavata.

export const ASSET_CLASS = {
  azionarioGlobale: {
    nome: 'Azioni mondiali (paesi sviluppati)',
    descrizione: 'Le maggiori aziende quotate di Stati Uniti, Europa e Giappone.',
    tipo: 'azionario',
    rendimentoAtteso: 0.07,
    volatilita: 0.15,
    fonte: 'MSCI World, serie storica — consultata il 2026-09-20',
  },
  // ... le altre cinque voci nella stessa forma
};

export const CHIAVI_ASSET = [
  'azionarioGlobale',
  'azionarioEmergenti',
  'obbligazionarioGovEur',
  'obbligazionarioGlobaleCoperto',
  'monetarioEur',
  'oro',
];

// Correlazioni storiche fra asset class, nell'ordine di CHIAVI_ASSET.
// Fonte: [indicare la fonte usata] — consultata il 2026-09-20.
export const MATRICE_CORRELAZIONE = [
  // ... sei righe da sei valori, simmetrica, diagonale a 1
];

// L'inflazione non è un'asset class ma serve al calcolo del potere d'acquisto.
export const INFLAZIONE = {
  nome: 'Inflazione italiana',
  rendimentoAtteso: 0.02,
  volatilita: 0.015,
  fonte: 'ISTAT, indice NIC — consultata il 2026-09-20',
};
```

- [ ] **Step 5: Eseguire i test e verificare che passino**

Run: `node --test test/asset-class.test.js`
Expected: PASS, 4 test superati.

- [ ] **Step 6: Commit**

```bash
git add js/dati/asset-class.js test/asset-class.test.js
git commit -m "Parametri e correlazioni delle asset class, con fonti

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 4: Decomposizione di Cholesky e rendimenti correlati

**Files:**
- Create: `js/motore/cholesky.js`
- Test: `test/cholesky.test.js`

**Interfaces:**
- Consumes: `creaGeneratore`, `creaNormale` da `js/motore/casuale.js`.
- Produces: `cholesky(matrice) -> number[][]` (triangolare inferiore), `creaCampionatore(matriceCorrelazione, normale) -> () => number[]` che restituisce un vettore di normali standard con la correlazione richiesta.

Motivo: le asset class non si muovono in modo indipendente. Se azionario e obbligazionario venissero estratti separatamente, la simulazione mostrerebbe una diversificazione che nella realtà non esiste, sovrastimando la sicurezza dei portafogli misti.

- [ ] **Step 1: Scrivere il test che fallisce**

Creare `test/cholesky.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cholesky, creaCampionatore } from '../js/motore/cholesky.js';
import { creaGeneratore, creaNormale } from '../js/motore/casuale.js';

test('la matrice identita si decompone in se stessa', () => {
  const L = cholesky([[1, 0], [0, 1]]);
  assert.deepEqual(L, [[1, 0], [0, 1]]);
});

test('L moltiplicata per la sua trasposta ricostruisce la matrice', () => {
  const originale = [
    [1, 0.5, 0.2],
    [0.5, 1, 0.3],
    [0.2, 0.3, 1],
  ];
  const L = cholesky(originale);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let somma = 0;
      for (let k = 0; k < 3; k++) somma += L[i][k] * L[j][k];
      assert.ok(Math.abs(somma - originale[i][j]) < 1e-10,
        `ricostruzione errata in [${i}][${j}]: ${somma} invece di ${originale[i][j]}`);
    }
  }
});

test('una matrice non definita positiva viene rifiutata', () => {
  assert.throws(() => cholesky([[1, 2], [2, 1]]), /definita positiva/i);
});

test('i campioni generati hanno la correlazione richiesta', () => {
  const correlazioneRichiesta = 0.7;
  const campiona = creaCampionatore(
    [[1, correlazioneRichiesta], [correlazioneRichiesta, 1]],
    creaNormale(creaGeneratore(123)),
  );
  const n = 100000;
  let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    const [x, y] = campiona();
    sx += x; sy += y; sxy += x * y; sxx += x * x; syy += y * y;
  }
  const covarianza = sxy / n - (sx / n) * (sy / n);
  const sdX = Math.sqrt(sxx / n - (sx / n) ** 2);
  const sdY = Math.sqrt(syy / n - (sy / n) ** 2);
  const correlazioneOttenuta = covarianza / (sdX * sdY);
  assert.ok(Math.abs(correlazioneOttenuta - correlazioneRichiesta) < 0.02,
    `correlazione ottenuta ${correlazioneOttenuta}`);
});

test('il campionatore restituisce un vettore lungo quanto la matrice', () => {
  const campiona = creaCampionatore(
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    creaNormale(creaGeneratore(5)),
  );
  assert.equal(campiona().length, 3);
});
```

- [ ] **Step 2: Eseguire il test e verificare che fallisca**

Run: `node --test test/cholesky.test.js`
Expected: FAIL — modulo inesistente.

- [ ] **Step 3: Scrivere l'implementazione**

Creare `js/motore/cholesky.js`:

```js
// Decomposizione di Cholesky: data una matrice di correlazione C, trova la
// matrice triangolare inferiore L tale che L * L^T = C. Moltiplicando un
// vettore di normali indipendenti per L si ottengono normali correlate
// esattamente come richiesto.

export function cholesky(matrice) {
  const n = matrice.length;
  const L = Array.from({ length: n }, () => new Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let somma = 0;
      for (let k = 0; k < j; k++) {
        somma += L[i][k] * L[j][k];
      }
      if (i === j) {
        const radicando = matrice[i][i] - somma;
        if (radicando <= 0) {
          throw new Error(
            'Matrice di correlazione non definita positiva: le correlazioni ' +
            'indicate non possono coesistere.',
          );
        }
        L[i][j] = Math.sqrt(radicando);
      } else {
        L[i][j] = (matrice[i][j] - somma) / L[j][j];
      }
    }
  }
  return L;
}

export function creaCampionatore(matriceCorrelazione, normale) {
  const L = cholesky(matriceCorrelazione);
  const n = L.length;
  return function campiona() {
    const indipendenti = new Array(n);
    for (let i = 0; i < n; i++) indipendenti[i] = normale();

    const correlati = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      let somma = 0;
      for (let k = 0; k <= i; k++) somma += L[i][k] * indipendenti[k];
      correlati[i] = somma;
    }
    return correlati;
  };
}
```

- [ ] **Step 4: Eseguire i test e verificare che passino**

Run: `node --test test/cholesky.test.js`
Expected: PASS, 5 test superati.

- [ ] **Step 5: Verificare che la matrice reale sia decomponibile**

Run: `node --input-type=module -e "import('./js/dati/asset-class.js').then(async (d) => { const { cholesky } = await import('./js/motore/cholesky.js'); cholesky(d.MATRICE_CORRELAZIONE); console.log('matrice valida'); })"`
Expected: stampa `matrice valida`. Se solleva un errore, le correlazioni del Task 3 sono internamente incoerenti e vanno corrette lì, non aggirate qui.

- [ ] **Step 6: Commit**

```bash
git add js/motore/cholesky.js test/cholesky.test.js
git commit -m "Decomposizione di Cholesky e campionamento correlato

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 5: Fiscalità e costi italiani

**Files:**
- Create: `js/motore/fiscalita.js`
- Test: `test/fiscalita.test.js`

**Interfaces:**
- Consumes: niente.
- Produces:
  - `ALIQUOTA_ORDINARIA = 0.26`, `ALIQUOTA_TITOLI_STATO = 0.125`, `ALIQUOTA_BOLLO = 0.002`
  - `applicaTer(valore, ter) -> number`
  - `calcolaBollo(valoreFineAnno) -> number`
  - `aliquotaMedia(allocazione) -> number` dove `allocazione` è `{ chiaveAsset: peso }`
  - `imposteSuPlusvalenza(valore, costoFiscale, aliquota) -> number`
  - `commissione(importo, profiloBroker) -> number` con `profiloBroker` `{ nome, fissa, percentuale, minimo, massimo }`
  - `PROFILI_BROKER` — array di profili realistici (a commissione fissa, percentuale con minimo e massimo, a zero commissioni)

Regola fiscale da rispettare: per gli ETF armonizzati la plusvalenza è reddito di capitale e la minusvalenza è reddito diverso, quindi **non** sono compensabili. Se il valore finale è inferiore al costo fiscale, l'imposta è zero e non si genera alcun credito utilizzabile: `imposteSuPlusvalenza` non restituisce mai un valore negativo.

L'aliquota sui titoli di Stato si applica solo alla quota di portafoglio che li contiene: su un portafoglio misto si usa la media pesata.

- [ ] **Step 1: Scrivere il test che fallisce**

Creare `test/fiscalita.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALIQUOTA_ORDINARIA,
  ALIQUOTA_TITOLI_STATO,
  ALIQUOTA_BOLLO,
  applicaTer,
  calcolaBollo,
  aliquotaMedia,
  imposteSuPlusvalenza,
  commissione,
  PROFILI_BROKER,
} from '../js/motore/fiscalita.js';

test('le aliquote italiane sono quelle vigenti', () => {
  assert.equal(ALIQUOTA_ORDINARIA, 0.26);
  assert.equal(ALIQUOTA_TITOLI_STATO, 0.125);
  assert.equal(ALIQUOTA_BOLLO, 0.002);
});

test('il TER erode il valore di un anno', () => {
  // 10.000 con TER 0,20% -> 10.000 * 0,998 = 9.980
  assert.ok(Math.abs(applicaTer(10000, 0.002) - 9980) < 1e-9);
});

test('il bollo e lo 0,2% del controvalore di fine anno', () => {
  // 50.000 * 0,002 = 100
  assert.ok(Math.abs(calcolaBollo(50000) - 100) < 1e-9);
});

test('un portafoglio solo azionario paga l aliquota ordinaria', () => {
  assert.equal(aliquotaMedia({ azionarioGlobale: 1 }), 0.26);
});

test('un portafoglio solo in titoli di Stato paga il 12,5%', () => {
  assert.equal(aliquotaMedia({ obbligazionarioGovEur: 1 }), 0.125);
});

test('un portafoglio misto paga la media pesata delle aliquote', () => {
  // 60% azionario al 26% + 40% titoli di Stato al 12,5% = 0,206
  const media = aliquotaMedia({ azionarioGlobale: 0.6, obbligazionarioGovEur: 0.4 });
  assert.ok(Math.abs(media - 0.206) < 1e-9, `aliquota ottenuta ${media}`);
});

test('l imposta colpisce solo la plusvalenza', () => {
  // guadagno 5.000 su 10.000 investiti, aliquota 26% -> 1.300
  assert.ok(Math.abs(imposteSuPlusvalenza(15000, 10000, 0.26) - 1300) < 1e-9);
});

test('in perdita non si paga imposta e non si genera credito', () => {
  assert.equal(imposteSuPlusvalenza(8000, 10000, 0.26), 0);
});

test('la commissione fissa non dipende dall importo', () => {
  const profilo = { nome: 'Fissa', fissa: 5, percentuale: 0, minimo: 0, massimo: Infinity };
  assert.equal(commissione(1000, profilo), 5);
  assert.equal(commissione(100000, profilo), 5);
});

test('la commissione percentuale rispetta minimo e massimo', () => {
  const profilo = { nome: 'Percentuale', fissa: 0, percentuale: 0.0019, minimo: 2.95, massimo: 19 };
  assert.equal(commissione(100, profilo), 2.95);       // sotto il minimo
  assert.ok(Math.abs(commissione(5000, profilo) - 9.5) < 1e-9); // nel mezzo
  assert.equal(commissione(1000000, profilo), 19);     // sopra il massimo
});

test('esiste almeno un profilo broker a costo zero', () => {
  assert.ok(PROFILI_BROKER.some((p) => commissione(1000, p) === 0));
});

test('ogni profilo broker ha i campi richiesti', () => {
  for (const profilo of PROFILI_BROKER) {
    assert.equal(typeof profilo.nome, 'string');
    assert.equal(typeof profilo.fissa, 'number');
    assert.equal(typeof profilo.percentuale, 'number');
    assert.equal(typeof profilo.minimo, 'number');
    assert.ok(profilo.massimo >= profilo.minimo);
  }
});
```

- [ ] **Step 2: Eseguire il test e verificare che fallisca**

Run: `node --test test/fiscalita.test.js`
Expected: FAIL — modulo inesistente.

- [ ] **Step 3: Scrivere l'implementazione**

Creare `js/motore/fiscalita.js`:

```js
// Costi e imposte italiane sugli investimenti finanziari.
// Riferimenti: D.L. 66/2014 (aliquota 26%), art. 3 D.L. 66/2014 per il
// regime agevolato al 12,5% su titoli di Stato e paesi white list,
// art. 13 Tariffa allegata al DPR 642/1972 per l'imposta di bollo.

export const ALIQUOTA_ORDINARIA = 0.26;
export const ALIQUOTA_TITOLI_STATO = 0.125;
export const ALIQUOTA_BOLLO = 0.002;

// Asset class che godono dell'aliquota ridotta sui titoli di Stato.
const ASSET_AGEVOLATE = new Set(['obbligazionarioGovEur']);

export function applicaTer(valore, ter) {
  return valore * (1 - ter);
}

export function calcolaBollo(valoreFineAnno) {
  return valoreFineAnno * ALIQUOTA_BOLLO;
}

export function aliquotaMedia(allocazione) {
  let pesoTotale = 0;
  let somma = 0;
  for (const [chiave, peso] of Object.entries(allocazione)) {
    if (peso <= 0) continue;
    const aliquota = ASSET_AGEVOLATE.has(chiave)
      ? ALIQUOTA_TITOLI_STATO
      : ALIQUOTA_ORDINARIA;
    somma += aliquota * peso;
    pesoTotale += peso;
  }
  return pesoTotale === 0 ? ALIQUOTA_ORDINARIA : somma / pesoTotale;
}

// Le minusvalenze sugli ETF armonizzati sono redditi diversi e non
// compensano le plusvalenze, che sono redditi di capitale. In perdita
// l'imposta è zero e non nasce alcun credito.
export function imposteSuPlusvalenza(valore, costoFiscale, aliquota) {
  const plusvalenza = valore - costoFiscale;
  if (plusvalenza <= 0) return 0;
  return plusvalenza * aliquota;
}

export function commissione(importo, profiloBroker) {
  const grezza = profiloBroker.fissa + importo * profiloBroker.percentuale;
  if (grezza === 0) return 0;
  return Math.min(Math.max(grezza, profiloBroker.minimo), profiloBroker.massimo);
}

// Profili di costo ispirati a intermediari realmente operanti in Italia,
// mantenuti generici perché le condizioni cambiano nel tempo.
export const PROFILI_BROKER = [
  { nome: 'Senza commissioni', fissa: 0, percentuale: 0, minimo: 0, massimo: 0 },
  { nome: 'Commissione fissa bassa', fissa: 1, percentuale: 0, minimo: 1, massimo: 1 },
  { nome: 'Commissione fissa media', fissa: 5, percentuale: 0, minimo: 5, massimo: 5 },
  { nome: 'Percentuale con minimo e massimo', fissa: 0, percentuale: 0.0019, minimo: 2.95, massimo: 19 },
];
```

Nota su `ASSET_AGEVOLATE`: l'elenco è esplicito e non derivato dal campo `tipo` delle asset class, perché non tutte le obbligazioni godono dell'aliquota ridotta — le obbligazioni societarie restano al 26%. Derivare l'agevolazione dal tipo produrrebbe un calcolo sbagliato appena si aggiungesse un'asset class corporate.

- [ ] **Step 4: Eseguire i test e verificare che passino**

Run: `node --test test/fiscalita.test.js`
Expected: PASS, 12 test superati.

- [ ] **Step 5: Commit**

```bash
git add js/motore/fiscalita.js test/fiscalita.test.js
git commit -m "Fiscalita italiana: aliquote, bollo, TER e commissioni

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 6: Simulazione Monte Carlo

**Files:**
- Create: `js/motore/montecarlo.js`
- Test: `test/montecarlo.test.js`

**Interfaces:**
- Consumes: `creaGeneratore`, `creaNormale`, `creaCampionatore`, `ASSET_CLASS`, `CHIAVI_ASSET`, `MATRICE_CORRELAZIONE`, `INFLAZIONE`, `applicaTer`, `calcolaBollo`, `aliquotaMedia`, `imposteSuPlusvalenza`.
- Produces:
  - `simula(parametri) -> Risultato`
  - `percentile(valoriOrdinati, frazione) -> number`

`parametri`:
```js
{
  capitaleIniziale: number,   // euro versati subito
  versamentoMensile: number,  // euro versati ogni mese (0 se assente)
  anni: number,               // orizzonte
  allocazione: { chiaveAsset: peso },  // pesi che sommano a 1
  terPortafoglio: number,     // TER medio ponderato, es. 0.002
  percorsi: number,           // default 10000
  seed: number,               // default 12345
  applicaImposte: boolean,    // default true
  applicaBollo: boolean,      // default true
}
```

`Risultato`:
```js
{
  anni: number,
  percentili: {               // ogni array ha lunghezza anni + 1, indice 0 = oggi
    p10: number[], p25: number[], p50: number[], p75: number[], p90: number[],
  },
  totaleVersato: number,      // capitale iniziale + versamenti
  valoreFinale: { p10, p25, p50, p75, p90 },  // al netto di imposte e bollo
  valoreFinaleLordo: { p10, p50, p90 },       // senza imposte né bollo
  valoreFinaleReale: { p10, p50, p90 },       // netto, a potere d'acquisto di oggi
  probabilitaPerdita: number, // quota di percorsi sotto il totale versato
}
```

Le imposte sulla plusvalenza sono calcolate **solo sul valore finale**, perché un ETF ad accumulazione le rinvia fino alla vendita. Il bollo invece si applica ogni anno.

- [ ] **Step 1: Scrivere il test che fallisce**

Creare `test/montecarlo.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simula, percentile } from '../js/motore/montecarlo.js';

const BASE = {
  capitaleIniziale: 10000,
  versamentoMensile: 0,
  anni: 10,
  allocazione: { azionarioGlobale: 1 },
  terPortafoglio: 0.002,
  percorsi: 2000,
  seed: 4242,
};

test('percentile restituisce il valore alla posizione richiesta', () => {
  const valori = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  assert.equal(percentile(valori, 0.5), 6);
  assert.equal(percentile(valori, 0), 1);
  assert.equal(percentile(valori, 1), 10);
});

test('lo stesso seed produce lo stesso risultato', () => {
  const a = simula(BASE);
  const b = simula(BASE);
  assert.deepEqual(a.valoreFinale, b.valoreFinale);
});

test('seed diversi producono risultati diversi', () => {
  const a = simula({ ...BASE, seed: 1 });
  const b = simula({ ...BASE, seed: 2 });
  assert.notEqual(a.valoreFinale.p50, b.valoreFinale.p50);
});

test('i percentili sono ordinati in ogni anno', () => {
  const r = simula(BASE);
  for (let anno = 0; anno <= BASE.anni; anno++) {
    assert.ok(r.percentili.p10[anno] <= r.percentili.p25[anno]);
    assert.ok(r.percentili.p25[anno] <= r.percentili.p50[anno]);
    assert.ok(r.percentili.p50[anno] <= r.percentili.p75[anno]);
    assert.ok(r.percentili.p75[anno] <= r.percentili.p90[anno]);
  }
});

test('l anno zero coincide con il capitale iniziale in ogni percentile', () => {
  const r = simula(BASE);
  assert.equal(r.percentili.p10[0], BASE.capitaleIniziale);
  assert.equal(r.percentili.p90[0], BASE.capitaleIniziale);
});

test('la mediana cresce in modo coerente col rendimento atteso', () => {
  const r = simula({ ...BASE, percorsi: 20000, applicaImposte: false, applicaBollo: false, terPortafoglio: 0 });
  // 10.000 al 7% annuo per 10 anni = circa 19.672 lordi.
  // La mediana di una log-normale sta sotto la media: accettiamo un ampio intervallo.
  assert.ok(r.valoreFinale.p50 > 14000, `mediana troppo bassa: ${r.valoreFinale.p50}`);
  assert.ok(r.valoreFinale.p50 < 24000, `mediana troppo alta: ${r.valoreFinale.p50}`);
});

test('il TER riduce il risultato finale', () => {
  const senza = simula({ ...BASE, terPortafoglio: 0 });
  const con = simula({ ...BASE, terPortafoglio: 0.005 });
  assert.ok(con.valoreFinale.p50 < senza.valoreFinale.p50);
});

test('le imposte riducono il risultato finale', () => {
  const lordo = simula({ ...BASE, applicaImposte: false, applicaBollo: false });
  const netto = simula({ ...BASE, applicaImposte: true, applicaBollo: true });
  assert.ok(netto.valoreFinale.p50 < lordo.valoreFinale.p50);
  assert.ok(netto.valoreFinaleLordo.p50 > netto.valoreFinale.p50);
});

test('i versamenti mensili aumentano il totale versato e il risultato', () => {
  const senza = simula(BASE);
  const con = simula({ ...BASE, versamentoMensile: 200 });
  assert.equal(senza.totaleVersato, 10000);
  assert.equal(con.totaleVersato, 10000 + 200 * 12 * 10);
  assert.ok(con.valoreFinale.p50 > senza.valoreFinale.p50);
});

test('un portafoglio obbligazionario e meno disperso di uno azionario', () => {
  const azioni = simula(BASE);
  const obbligazioni = simula({ ...BASE, allocazione: { obbligazionarioGovEur: 1 } });
  const dispersioneAzioni = azioni.valoreFinale.p90 - azioni.valoreFinale.p10;
  const dispersioneObbligazioni = obbligazioni.valoreFinale.p90 - obbligazioni.valoreFinale.p10;
  assert.ok(dispersioneObbligazioni < dispersioneAzioni);
});

test('il valore reale e inferiore al nominale quando c e inflazione', () => {
  const r = simula(BASE);
  assert.ok(r.valoreFinaleReale.p50 < r.valoreFinale.p50);
});

test('la probabilita di perdita e una frazione fra 0 e 1', () => {
  const r = simula(BASE);
  assert.ok(r.probabilitaPerdita >= 0 && r.probabilitaPerdita <= 1);
});

test('un portafoglio monetario ha probabilita di perdita molto bassa', () => {
  const r = simula({ ...BASE, allocazione: { monetarioEur: 1 } });
  assert.ok(r.probabilitaPerdita < 0.10, `probabilita ${r.probabilitaPerdita}`);
});

test('un allocazione con pesi che non sommano a 1 viene rifiutata', () => {
  assert.throws(() => simula({ ...BASE, allocazione: { azionarioGlobale: 0.5 } }), /somma/i);
});
```

- [ ] **Step 2: Eseguire il test e verificare che fallisca**

Run: `node --test test/montecarlo.test.js`
Expected: FAIL — modulo inesistente.

- [ ] **Step 3: Scrivere l'implementazione**

Creare `js/motore/montecarlo.js`:

```js
// Simulazione Monte Carlo del valore di un portafoglio nel tempo.
// Non produce una previsione: produce una distribuzione di esiti possibili.

import { creaGeneratore, creaNormale } from './casuale.js';
import { creaCampionatore } from './cholesky.js';
import {
  ASSET_CLASS, CHIAVI_ASSET, MATRICE_CORRELAZIONE, INFLAZIONE,
} from '../dati/asset-class.js';
import {
  applicaTer, calcolaBollo, aliquotaMedia, imposteSuPlusvalenza,
} from './fiscalita.js';

const PERCORSI_DEFAULT = 10000;
const SEED_DEFAULT = 12345;

export function percentile(valoriOrdinati, frazione) {
  const indice = Math.min(
    valoriOrdinati.length - 1,
    Math.floor(frazione * valoriOrdinati.length),
  );
  return valoriOrdinati[indice];
}

export function simula(parametri) {
  const {
    capitaleIniziale, versamentoMensile = 0, anni, allocazione,
    terPortafoglio = 0, percorsi = PERCORSI_DEFAULT, seed = SEED_DEFAULT,
    applicaImposte = true, applicaBollo = true,
  } = parametri;

  verificaAllocazione(allocazione);

  const versamentoAnnuo = versamentoMensile * 12;
  const totaleVersato = capitaleIniziale + versamentoAnnuo * anni;
  const aliquota = aliquotaMedia(allocazione);

  const generatore = creaGeneratore(seed);
  const normale = creaNormale(generatore);
  const campiona = creaCampionatore(MATRICE_CORRELAZIONE, normale);

  // Parametri log-normali per ciascuna asset class, calcolati una volta sola.
  const parametriLog = CHIAVI_ASSET.map((chiave) =>
    parametriLogNormali(ASSET_CLASS[chiave].rendimentoAtteso, ASSET_CLASS[chiave].volatilita));
  const pesi = CHIAVI_ASSET.map((chiave) => allocazione[chiave] ?? 0);
  const inflazioneLog = parametriLogNormali(INFLAZIONE.rendimentoAtteso, INFLAZIONE.volatilita);

  // valoriPerAnno[anno] raccoglie il valore netto di ogni percorso in quell'anno.
  const valoriPerAnno = Array.from({ length: anni + 1 }, () => new Array(percorsi));
  const finaliLordi = new Array(percorsi);
  const finaliReali = new Array(percorsi);
  let percorsiInPerdita = 0;

  for (let p = 0; p < percorsi; p++) {
    let valore = capitaleIniziale;
    let valoreLordo = capitaleIniziale;
    let costoFiscale = capitaleIniziale;
    let indicePrezzi = 1;

    valoriPerAnno[0][p] = capitaleIniziale;

    for (let anno = 1; anno <= anni; anno++) {
      // I versamenti dell'anno entrano all'inizio del periodo.
      valore += versamentoAnnuo;
      valoreLordo += versamentoAnnuo;
      costoFiscale += versamentoAnnuo;

      const shock = campiona();
      let rendimento = 0;
      for (let i = 0; i < CHIAVI_ASSET.length; i++) {
        if (pesi[i] === 0) continue;
        rendimento += pesi[i] * rendimentoDaShock(parametriLog[i], shock[i]);
      }

      valore *= 1 + rendimento;
      valoreLordo *= 1 + rendimento;
      valore = applicaTer(valore, terPortafoglio);

      if (applicaBollo) {
        valore -= calcolaBollo(valore);
      }

      indicePrezzi *= 1 + rendimentoDaShock(inflazioneLog, normale());

      valoriPerAnno[anno][p] = valore;
    }

    let valoreNetto = valore;
    if (applicaImposte) {
      valoreNetto -= imposteSuPlusvalenza(valore, costoFiscale, aliquota);
      valoriPerAnno[anni][p] = valoreNetto;
    }

    finaliLordi[p] = valoreLordo;
    finaliReali[p] = valoreNetto / indicePrezzi;
    if (valoreNetto < totaleVersato) percorsiInPerdita++;
  }

  const percentili = { p10: [], p25: [], p50: [], p75: [], p90: [] };
  for (let anno = 0; anno <= anni; anno++) {
    const ordinati = valoriPerAnno[anno].slice().sort((a, b) => a - b);
    percentili.p10.push(percentile(ordinati, 0.10));
    percentili.p25.push(percentile(ordinati, 0.25));
    percentili.p50.push(percentile(ordinati, 0.50));
    percentili.p75.push(percentile(ordinati, 0.75));
    percentili.p90.push(percentile(ordinati, 0.90));
  }

  const lordiOrdinati = finaliLordi.slice().sort((a, b) => a - b);
  const realiOrdinati = finaliReali.slice().sort((a, b) => a - b);

  return {
    anni,
    percentili,
    totaleVersato,
    valoreFinale: {
      p10: percentili.p10[anni], p25: percentili.p25[anni], p50: percentili.p50[anni],
      p75: percentili.p75[anni], p90: percentili.p90[anni],
    },
    valoreFinaleLordo: {
      p10: percentile(lordiOrdinati, 0.10),
      p50: percentile(lordiOrdinati, 0.50),
      p90: percentile(lordiOrdinati, 0.90),
    },
    valoreFinaleReale: {
      p10: percentile(realiOrdinati, 0.10),
      p50: percentile(realiOrdinati, 0.50),
      p90: percentile(realiOrdinati, 0.90),
    },
    probabilitaPerdita: percorsiInPerdita / percorsi,
  };
}

function verificaAllocazione(allocazione) {
  const somma = Object.values(allocazione).reduce((a, b) => a + b, 0);
  if (Math.abs(somma - 1) > 1e-6) {
    throw new Error(`I pesi dell'allocazione devono sommare a 1, sommano a ${somma}.`);
  }
}

// Da rendimento atteso e volatilità in termini semplici ai parametri della
// log-normale sottostante, così che la distribuzione generata abbia
// effettivamente la media e la deviazione richieste.
function parametriLogNormali(rendimentoAtteso, volatilita) {
  const varianzaLog = Math.log(1 + (volatilita ** 2) / ((1 + rendimentoAtteso) ** 2));
  const mediaLog = Math.log(1 + rendimentoAtteso) - varianzaLog / 2;
  return { mediaLog, deviazioneLog: Math.sqrt(varianzaLog) };
}

function rendimentoDaShock({ mediaLog, deviazioneLog }, z) {
  return Math.exp(mediaLog + deviazioneLog * z) - 1;
}
```

- [ ] **Step 4: Eseguire i test e verificare che passino**

Run: `node --test test/montecarlo.test.js`
Expected: PASS, 14 test superati.

Se il test sulla mediana fallisce, il sospetto va a `parametriLogNormali`: verificare che con volatilità zero il rendimento generato coincida esattamente con il rendimento atteso.

- [ ] **Step 5: Verificare i tempi di esecuzione**

Run: `node --input-type=module -e "import('./js/motore/montecarlo.js').then(({ simula }) => { const t = Date.now(); simula({ capitaleIniziale: 10000, anni: 30, allocazione: { azionarioGlobale: 0.6, obbligazionarioGovEur: 0.4 }, percorsi: 10000 }); console.log(Date.now() - t, 'ms'); })"`
Expected: sotto i 2000 ms. Una simulazione completa deve restare istantanea nel browser; se supera i 2 secondi, annotarlo per la fase 2, dove andrà spostata in un Web Worker.

- [ ] **Step 6: Commit**

```bash
git add js/motore/montecarlo.js test/montecarlo.test.js
git commit -m "Simulazione Monte Carlo con costi, imposte e inflazione

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 7: Serie storiche annuali

**Files:**
- Create: `js/dati/serie-storiche.js`
- Test: `test/serie-storiche.test.js`

**Interfaces:**
- Consumes: niente.
- Produces: `SERIE_STORICHE` nella forma `{ chiaveAsset: { [anno]: rendimento } }`, `ANNO_INIZIO`, `ANNO_FINE`, `INFLAZIONE_STORICA` (`{ [anno]: rendimento }`), `FONTI_SERIE` (oggetto che associa a ogni chiave la fonte e la data di consultazione).

- [ ] **Step 1: Raccogliere i dati dalle fonti**

Servono rendimenti **annuali totali** (inclusi i dividendi), dal 1970 all'ultimo anno completo, per: azionario globale, azionario USA, obbligazionario governativo, monetario, oro. Più l'inflazione italiana sullo stesso intervallo.

Fonti da consultare: dataset annuali di Aswath Damodaran (NYU Stern) per azionario USA, titoli di Stato e liquidità; serie MSCI World per l'azionario globale; World Gold Council per l'oro; ISTAT per l'inflazione italiana.

Regola vincolante: nessun valore va inserito a memoria. Se una serie non è reperibile per un intervallo, si accorcia l'intervallo e lo si dichiara in `FONTI_SERIE`, invece di riempire i buchi con stime.

- [ ] **Step 2: Scrivere il test che fallisce**

Creare `test/serie-storiche.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SERIE_STORICHE, ANNO_INIZIO, ANNO_FINE, INFLAZIONE_STORICA, FONTI_SERIE,
} from '../js/dati/serie-storiche.js';

test('l intervallo coperto e sensato', () => {
  assert.ok(ANNO_INIZIO <= 1975, `serie troppo corta: parte dal ${ANNO_INIZIO}`);
  assert.ok(ANNO_FINE >= 2023, `serie non aggiornata: finisce nel ${ANNO_FINE}`);
});

test('ogni serie copre tutti gli anni dichiarati senza buchi', () => {
  for (const [chiave, serie] of Object.entries(SERIE_STORICHE)) {
    for (let anno = ANNO_INIZIO; anno <= ANNO_FINE; anno++) {
      assert.equal(typeof serie[anno], 'number',
        `manca il rendimento ${anno} per ${chiave}`);
    }
  }
});

test('i rendimenti annuali sono plausibili', () => {
  for (const [chiave, serie] of Object.entries(SERIE_STORICHE)) {
    for (const [anno, rendimento] of Object.entries(serie)) {
      assert.ok(rendimento > -0.7 && rendimento < 1.5,
        `rendimento implausibile ${rendimento} per ${chiave} nel ${anno}`);
    }
  }
});

test('l inflazione storica copre lo stesso intervallo', () => {
  for (let anno = ANNO_INIZIO; anno <= ANNO_FINE; anno++) {
    assert.equal(typeof INFLAZIONE_STORICA[anno], 'number', `manca l inflazione ${anno}`);
  }
});

test('ogni serie dichiara la propria fonte', () => {
  for (const chiave of Object.keys(SERIE_STORICHE)) {
    assert.ok(FONTI_SERIE[chiave], `manca la fonte per ${chiave}`);
    assert.ok(FONTI_SERIE[chiave].length > 10);
  }
});

test('il 2008 e stato un anno negativo per l azionario', () => {
  assert.ok(SERIE_STORICHE.azionarioGlobale[2008] < -0.3,
    'il 2008 deve registrare il crollo della crisi finanziaria');
});

test('il 2022 e stato negativo sia per azioni sia per obbligazioni', () => {
  assert.ok(SERIE_STORICHE.azionarioGlobale[2022] < 0);
  assert.ok(SERIE_STORICHE.obbligazionarioGovEur[2022] < 0);
});
```

Gli ultimi due test sono controlli di sanità sui dati: verificano che quanto inserito corrisponda a fatti storici noti, non che l'algoritmo funzioni.

- [ ] **Step 3: Eseguire il test e verificare che fallisca**

Run: `node --test test/serie-storiche.test.js`
Expected: FAIL — modulo inesistente.

- [ ] **Step 4: Scrivere il file dei dati**

Creare `js/dati/serie-storiche.js` con i dati verificati allo Step 1:

```js
// Rendimenti annuali totali reali (dividendi inclusi), espressi come frazione.
// Nessun valore inserito a memoria: ogni serie cita la fonte in FONTI_SERIE.

export const ANNO_INIZIO = 1970;
export const ANNO_FINE = 2025;

export const SERIE_STORICHE = {
  azionarioGlobale: { 1970: 0.0, /* ... un valore per ogni anno ... */ },
  azionarioUsa: { /* ... */ },
  obbligazionarioGovEur: { /* ... */ },
  monetarioEur: { /* ... */ },
  oro: { /* ... */ },
};

export const INFLAZIONE_STORICA = { /* ... un valore per ogni anno ... */ };

export const FONTI_SERIE = {
  azionarioGlobale: 'MSCI World total return — consultata il 2026-09-20',
  // ... una riga per ogni serie
};
```

- [ ] **Step 5: Eseguire i test e verificare che passino**

Run: `node --test test/serie-storiche.test.js`
Expected: PASS, 7 test superati.

- [ ] **Step 6: Commit**

```bash
git add js/dati/serie-storiche.js test/serie-storiche.test.js
git commit -m "Serie storiche annuali dal 1970 con fonti verificate

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 8: Backtest storico

**Files:**
- Create: `js/motore/backtest.js`
- Test: `test/backtest.test.js`

**Interfaces:**
- Consumes: `SERIE_STORICHE`, `ANNO_INIZIO`, `ANNO_FINE` da `js/dati/serie-storiche.js`; `applicaTer` da `js/motore/fiscalita.js`. Il backtest lavora al lordo di imposte e bollo: mostra l'andamento del mercato, non il netto in tasca, e mescolare le due cose renderebbe illeggibile il confronto fra finestre storiche.
- Produces:
  - `rigioca({ allocazione, annoPartenza, anni, capitaleIniziale, versamentoMensile, terPortafoglio }) -> { annoPartenza, annoFine, valori: number[], valoreFinale, totaleVersato, rendimentoAnnualizzato, maxDrawdown, anniRecupero }`
  - `finestraPeggiore({ allocazione, anni, ...resto }) -> risultato di rigioca`
  - `tutteLeFinestre({ allocazione, anni, ...resto }) -> risultato[]`
  - `calcolaMaxDrawdown(valori) -> { profondita, annoInizio, annoMinimo, anniRecupero }`

`anniRecupero` vale `null` se il valore non è ancora tornato al massimo precedente entro la fine della finestra.

- [ ] **Step 1: Scrivere il test che fallisce**

Creare `test/backtest.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  rigioca, finestraPeggiore, tutteLeFinestre, calcolaMaxDrawdown,
} from '../js/motore/backtest.js';

const BASE = {
  allocazione: { azionarioGlobale: 1 },
  capitaleIniziale: 10000,
  versamentoMensile: 0,
  terPortafoglio: 0,
};

test('calcolaMaxDrawdown trova la discesa piu profonda', () => {
  const r = calcolaMaxDrawdown([100, 120, 60, 80, 130]);
  // massimo 120, minimo successivo 60 -> discesa del 50%
  assert.ok(Math.abs(r.profondita - 0.5) < 1e-9);
  assert.equal(r.annoInizio, 1);
  assert.equal(r.annoMinimo, 2);
});

test('calcolaMaxDrawdown conta gli anni fino al recupero', () => {
  const r = calcolaMaxDrawdown([100, 120, 60, 80, 130]);
  // dal picco all indice 1 al superamento all indice 4 -> 3 anni
  assert.equal(r.anniRecupero, 3);
});

test('calcolaMaxDrawdown segnala il mancato recupero', () => {
  const r = calcolaMaxDrawdown([100, 120, 60, 70, 80]);
  assert.equal(r.anniRecupero, null);
});

test('una serie sempre crescente non ha drawdown', () => {
  const r = calcolaMaxDrawdown([100, 110, 120, 130]);
  assert.equal(r.profondita, 0);
});

test('rigioca restituisce un valore per ogni anno piu l anno zero', () => {
  const r = rigioca({ ...BASE, annoPartenza: 2000, anni: 10 });
  assert.equal(r.valori.length, 11);
  assert.equal(r.valori[0], 10000);
  assert.equal(r.annoPartenza, 2000);
  assert.equal(r.annoFine, 2010);
});

test('chi ha investito nel 2000 ha subito una lunga discesa', () => {
  const r = rigioca({ ...BASE, annoPartenza: 2000, anni: 15 });
  assert.ok(r.maxDrawdown.profondita > 0.35,
    `drawdown atteso oltre il 35%, ottenuto ${r.maxDrawdown.profondita}`);
});

test('il rendimento annualizzato e coerente col valore finale', () => {
  const r = rigioca({ ...BASE, annoPartenza: 1990, anni: 20 });
  const atteso = (r.valoreFinale / r.totaleVersato) ** (1 / 20) - 1;
  assert.ok(Math.abs(r.rendimentoAnnualizzato - atteso) < 1e-9);
});

test('il TER riduce il valore finale del backtest', () => {
  const senza = rigioca({ ...BASE, annoPartenza: 1990, anni: 20, terPortafoglio: 0 });
  const con = rigioca({ ...BASE, annoPartenza: 1990, anni: 20, terPortafoglio: 0.005 });
  assert.ok(con.valoreFinale < senza.valoreFinale);
});

test('tutteLeFinestre copre ogni partenza possibile', () => {
  const finestre = tutteLeFinestre({ ...BASE, anni: 10 });
  assert.ok(finestre.length > 30);
  for (const f of finestre) {
    assert.equal(f.valori.length, 11);
  }
});

test('finestraPeggiore ha il rendimento piu basso fra tutte', () => {
  const peggiore = finestraPeggiore({ ...BASE, anni: 10 });
  const tutte = tutteLeFinestre({ ...BASE, anni: 10 });
  for (const f of tutte) {
    assert.ok(peggiore.rendimentoAnnualizzato <= f.rendimentoAnnualizzato + 1e-12);
  }
});

test('i versamenti periodici aumentano il totale versato', () => {
  const r = rigioca({ ...BASE, annoPartenza: 2005, anni: 10, versamentoMensile: 100 });
  assert.equal(r.totaleVersato, 10000 + 100 * 12 * 10);
});

test('una finestra che esce dai dati disponibili viene rifiutata', () => {
  assert.throws(() => rigioca({ ...BASE, annoPartenza: 1960, anni: 10 }), /disponibil/i);
});
```

- [ ] **Step 2: Eseguire il test e verificare che fallisca**

Run: `node --test test/backtest.test.js`
Expected: FAIL — modulo inesistente.

- [ ] **Step 3: Scrivere l'implementazione**

Creare `js/motore/backtest.js`:

```js
// Rigioco di un portafoglio sui rendimenti realmente accaduti.
// Il Monte Carlo mostra cosa potrebbe succedere; il backtest mostra cosa è
// successo davvero, comprese le sequenze sfortunate che una media nasconde.

import {
  SERIE_STORICHE, ANNO_INIZIO, ANNO_FINE,
} from '../dati/serie-storiche.js';
import { applicaTer } from './fiscalita.js';

export function rigioca({
  allocazione, annoPartenza, anni, capitaleIniziale,
  versamentoMensile = 0, terPortafoglio = 0,
}) {
  if (annoPartenza < ANNO_INIZIO || annoPartenza + anni > ANNO_FINE) {
    throw new Error(
      `Finestra ${annoPartenza}-${annoPartenza + anni} fuori dai dati ` +
      `disponibili (${ANNO_INIZIO}-${ANNO_FINE}).`,
    );
  }

  const versamentoAnnuo = versamentoMensile * 12;
  const valori = [capitaleIniziale];
  let valore = capitaleIniziale;

  for (let scarto = 1; scarto <= anni; scarto++) {
    const anno = annoPartenza + scarto;
    valore += versamentoAnnuo;

    let rendimento = 0;
    for (const [chiave, peso] of Object.entries(allocazione)) {
      if (peso === 0) continue;
      const serie = SERIE_STORICHE[chiave];
      if (!serie) throw new Error(`Serie storica mancante per ${chiave}.`);
      rendimento += peso * serie[anno];
    }

    valore *= 1 + rendimento;
    valore = applicaTer(valore, terPortafoglio);
    valori.push(valore);
  }

  const totaleVersato = capitaleIniziale + versamentoAnnuo * anni;

  return {
    annoPartenza,
    annoFine: annoPartenza + anni,
    valori,
    valoreFinale: valore,
    totaleVersato,
    rendimentoAnnualizzato: (valore / totaleVersato) ** (1 / anni) - 1,
    maxDrawdown: calcolaMaxDrawdown(valori),
  };
}

export function calcolaMaxDrawdown(valori) {
  let picco = valori[0];
  let indicePicco = 0;
  let profondita = 0;
  let annoInizio = 0;
  let annoMinimo = 0;

  for (let i = 1; i < valori.length; i++) {
    if (valori[i] > picco) {
      picco = valori[i];
      indicePicco = i;
      continue;
    }
    const caduta = (picco - valori[i]) / picco;
    if (caduta > profondita) {
      profondita = caduta;
      annoInizio = indicePicco;
      annoMinimo = i;
    }
  }

  let anniRecupero = null;
  if (profondita > 0) {
    const livelloPicco = valori[annoInizio];
    for (let i = annoMinimo; i < valori.length; i++) {
      if (valori[i] >= livelloPicco) {
        anniRecupero = i - annoInizio;
        break;
      }
    }
  }

  return { profondita, annoInizio, annoMinimo, anniRecupero };
}

export function tutteLeFinestre(parametri) {
  const { anni } = parametri;
  const finestre = [];
  for (let anno = ANNO_INIZIO; anno + anni <= ANNO_FINE; anno++) {
    finestre.push(rigioca({ ...parametri, annoPartenza: anno }));
  }
  return finestre;
}

export function finestraPeggiore(parametri) {
  return tutteLeFinestre(parametri).reduce((peggiore, corrente) =>
    corrente.rendimentoAnnualizzato < peggiore.rendimentoAnnualizzato ? corrente : peggiore);
}
```

- [ ] **Step 4: Eseguire i test e verificare che passino**

Run: `node --test test/backtest.test.js`
Expected: PASS, 12 test superati.

- [ ] **Step 5: Commit**

```bash
git add js/motore/backtest.js test/backtest.test.js
git commit -m "Backtest storico con drawdown e finestra peggiore

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 9: Portafogli modello e profili di rischio

**Files:**
- Create: `js/motore/portafogli.js`
- Test: `test/portafogli.test.js`

**Interfaces:**
- Consumes: `ASSET_CLASS`, `CHIAVI_ASSET`.
- Produces:
  - `PROFILI` — array ordinato dal più prudente al più aggressivo, ogni voce `{ chiave, nome, descrizione, orizzonteMinimoAnni, perditaAnnualeTipica }`
  - `PORTAFOGLI` — `{ chiaveProfilo: Portafoglio[] }`, almeno tre portafogli per profilo
  - `quotaAzionaria(allocazione) -> number`
  - `terMedio(portafoglio) -> number`

`Portafoglio`: `{ nome, descrizione, allocazione, ter, numeroStrumenti }`. `numeroStrumenti` indica quanti ETF servono per realizzarlo: è un criterio di scelta concreto, perché un portafoglio a un solo strumento è molto più semplice da gestire di uno a cinque.

- [ ] **Step 1: Scrivere il test che fallisce**

Creare `test/portafogli.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFILI, PORTAFOGLI, quotaAzionaria, terMedio } from '../js/motore/portafogli.js';
import { ASSET_CLASS } from '../js/dati/asset-class.js';

test('i profili vanno dal piu prudente al piu aggressivo', () => {
  assert.ok(PROFILI.length >= 4);
  for (let i = 1; i < PROFILI.length; i++) {
    assert.ok(PROFILI[i].orizzonteMinimoAnni >= PROFILI[i - 1].orizzonteMinimoAnni,
      'l orizzonte minimo non e crescente');
  }
});

test('ogni profilo ha almeno tre portafogli', () => {
  for (const profilo of PROFILI) {
    const lista = PORTAFOGLI[profilo.chiave];
    assert.ok(Array.isArray(lista), `mancano i portafogli per ${profilo.chiave}`);
    assert.ok(lista.length >= 3, `solo ${lista?.length} portafogli per ${profilo.chiave}`);
  }
});

test('ogni allocazione somma a 1 e usa asset class esistenti', () => {
  for (const lista of Object.values(PORTAFOGLI)) {
    for (const portafoglio of lista) {
      const somma = Object.values(portafoglio.allocazione).reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(somma - 1) < 1e-9,
        `${portafoglio.nome} somma a ${somma}`);
      for (const chiave of Object.keys(portafoglio.allocazione)) {
        assert.ok(ASSET_CLASS[chiave], `asset class sconosciuta: ${chiave}`);
      }
    }
  }
});

test('ogni portafoglio dichiara nome, descrizione, TER e numero di strumenti', () => {
  for (const lista of Object.values(PORTAFOGLI)) {
    for (const p of lista) {
      assert.ok(p.nome.length > 0);
      assert.ok(p.descrizione.length > 20, `descrizione troppo breve per ${p.nome}`);
      assert.ok(p.ter > 0 && p.ter < 0.01, `TER implausibile per ${p.nome}: ${p.ter}`);
      assert.ok(p.numeroStrumenti >= 1 && p.numeroStrumenti <= 6);
    }
  }
});

test('la quota azionaria cresce col profilo di rischio', () => {
  const quoteMedie = PROFILI.map((profilo) => {
    const lista = PORTAFOGLI[profilo.chiave];
    const somma = lista.reduce((acc, p) => acc + quotaAzionaria(p.allocazione), 0);
    return somma / lista.length;
  });
  for (let i = 1; i < quoteMedie.length; i++) {
    assert.ok(quoteMedie[i] > quoteMedie[i - 1],
      `il profilo ${PROFILI[i].chiave} non e piu azionario del precedente`);
  }
});

test('quotaAzionaria somma solo le asset class azionarie', () => {
  assert.equal(quotaAzionaria({ azionarioGlobale: 0.6, obbligazionarioGovEur: 0.4 }), 0.6);
  assert.ok(Math.abs(quotaAzionaria({ azionarioGlobale: 0.5, azionarioEmergenti: 0.1, monetarioEur: 0.4 }) - 0.6) < 1e-9);
});

test('il profilo piu prudente non supera il 30% di azioni', () => {
  for (const p of PORTAFOGLI[PROFILI[0].chiave]) {
    assert.ok(quotaAzionaria(p.allocazione) <= 0.30, `${p.nome} troppo azionario per un prudente`);
  }
});

test('terMedio restituisce il TER dichiarato dal portafoglio', () => {
  const esempio = PORTAFOGLI[PROFILI[0].chiave][0];
  assert.equal(terMedio(esempio), esempio.ter);
});
```

- [ ] **Step 2: Eseguire il test e verificare che fallisca**

Run: `node --test test/portafogli.test.js`
Expected: FAIL — modulo inesistente.

- [ ] **Step 3: Scrivere l'implementazione**

Creare `js/motore/portafogli.js`. Quattro profili: `prudente`, `equilibrato`, `dinamico`, `aggressivo`. Per ciascuno almeno tre portafogli, differenziati per numero di strumenti: uno a strumento singolo (multi-asset già pronto), uno a due o tre strumenti, uno più articolato.

```js
// Portafogli modello per profilo di rischio.
// Non sono raccomandazioni: sono esempi di come si combinano le asset class,
// pensati per essere confrontati fra loro.

import { ASSET_CLASS } from '../dati/asset-class.js';

export const PROFILI = [
  {
    chiave: 'prudente',
    nome: 'Prudente',
    descrizione: 'Preferisci la stabilità. Accetti un rendimento contenuto pur di vedere oscillazioni piccole.',
    orizzonteMinimoAnni: 2,
    perditaAnnualeTipica: 0.05, // quanto può scendere in un anno brutto
  },
  {
    chiave: 'equilibrato',
    nome: 'Equilibrato',
    descrizione: 'Cerchi un compromesso: una crescita apprezzabile accettando qualche anno storto.',
    orizzonteMinimoAnni: 5,
    perditaAnnualeTipica: 0.12,
  },
  {
    chiave: 'dinamico',
    nome: 'Dinamico',
    descrizione: 'Punti alla crescita e sai che per ottenerla dovrai attraversare periodi lunghi in perdita.',
    orizzonteMinimoAnni: 8,
    perditaAnnualeTipica: 0.22,
  },
  {
    chiave: 'aggressivo',
    nome: 'Aggressivo',
    descrizione: 'Massima crescita attesa. Devi poter guardare il capitale dimezzarsi senza vendere.',
    orizzonteMinimoAnni: 12,
    perditaAnnualeTipica: 0.35,
  },
];

export const PORTAFOGLI = {
  prudente: [
    {
      nome: 'Tutto in uno prudente',
      descrizione: 'Un unico strumento multi-asset che tiene dentro azioni e obbligazioni già bilanciate e le ribilancia da solo.',
      allocazione: { azionarioGlobale: 0.20, obbligazionarioGovEur: 0.55, monetarioEur: 0.25 },
      ter: 0.0025,
      numeroStrumenti: 1,
    },
    {
      nome: 'Due strumenti, massima semplicità',
      descrizione: 'Un ETF azionario mondiale e uno di titoli di Stato europei. Facile da capire e da ribilanciare a mano.',
      allocazione: { azionarioGlobale: 0.20, obbligazionarioGovEur: 0.80 },
      ter: 0.0018,
      numeroStrumenti: 2,
    },
    {
      nome: 'Con cuscinetto liquido',
      descrizione: 'Tiene una quota importante in strumenti monetari, pronta da usare senza dover vendere in perdita.',
      allocazione: { azionarioGlobale: 0.15, obbligazionarioGovEur: 0.45, monetarioEur: 0.40 },
      ter: 0.0015,
      numeroStrumenti: 3,
    },
  ],
  equilibrato: [
    {
      nome: 'Tutto in uno bilanciato',
      descrizione: 'Un solo strumento che divide il capitale fra azioni mondiali e obbligazioni, ribilanciandosi automaticamente.',
      allocazione: { azionarioGlobale: 0.40, obbligazionarioGovEur: 0.45, obbligazionarioGlobaleCoperto: 0.15 },
      ter: 0.0025,
      numeroStrumenti: 1,
    },
    {
      nome: 'Il classico 40/60',
      descrizione: 'Quaranta per cento in azioni mondiali, sessanta in titoli di Stato europei. Due strumenti, nessuna complicazione.',
      allocazione: { azionarioGlobale: 0.40, obbligazionarioGovEur: 0.60 },
      ter: 0.0020,
      numeroStrumenti: 2,
    },
    {
      nome: 'Bilanciato con oro',
      descrizione: 'Aggiunge una piccola quota di oro, che storicamente si muove in modo poco legato ad azioni e obbligazioni.',
      allocazione: { azionarioGlobale: 0.45, obbligazionarioGovEur: 0.40, oro: 0.05, monetarioEur: 0.10 },
      ter: 0.0028,
      numeroStrumenti: 4,
    },
  ],
  dinamico: [
    {
      nome: 'Tutto in uno dinamico',
      descrizione: 'Prevalenza azionaria con una parte obbligazionaria che attutisce i cali, in un unico strumento.',
      allocazione: { azionarioGlobale: 0.65, obbligazionarioGovEur: 0.25, obbligazionarioGlobaleCoperto: 0.10 },
      ter: 0.0025,
      numeroStrumenti: 1,
    },
    {
      nome: 'Il classico 70/30',
      descrizione: 'Settanta per cento in azioni mondiali, trenta in titoli di Stato. Il compromesso più diffuso per orizzonti lunghi.',
      allocazione: { azionarioGlobale: 0.70, obbligazionarioGovEur: 0.30 },
      ter: 0.0020,
      numeroStrumenti: 2,
    },
    {
      nome: 'Dinamico diversificato',
      descrizione: 'Aggiunge mercati emergenti e oro alla base azionaria, distribuendo il rischio su più fonti.',
      allocazione: { azionarioGlobale: 0.55, azionarioEmergenti: 0.10, obbligazionarioGlobaleCoperto: 0.25, oro: 0.10 },
      ter: 0.0030,
      numeroStrumenti: 4,
    },
  ],
  aggressivo: [
    {
      nome: 'Un solo ETF azionario mondiale',
      descrizione: 'Il portafoglio più semplice che esista: un unico strumento che compra le maggiori aziende dei paesi sviluppati.',
      allocazione: { azionarioGlobale: 1.00 },
      ter: 0.0020,
      numeroStrumenti: 1,
    },
    {
      nome: 'Il mondo intero',
      descrizione: 'Azioni dei paesi sviluppati più una quota di mercati emergenti, per coprire tutte le economie quotate.',
      allocazione: { azionarioGlobale: 0.88, azionarioEmergenti: 0.12 },
      ter: 0.0022,
      numeroStrumenti: 2,
    },
    {
      nome: 'Azionario con zavorra',
      descrizione: 'Quasi tutto azionario, con una piccola parte prudente che rende i cali un po meno violenti.',
      allocazione: { azionarioGlobale: 0.75, azionarioEmergenti: 0.10, obbligazionarioGovEur: 0.10, oro: 0.05 },
      ter: 0.0025,
      numeroStrumenti: 4,
    },
  ],
};

export function quotaAzionaria(allocazione) {
  let quota = 0;
  for (const [chiave, peso] of Object.entries(allocazione)) {
    if (ASSET_CLASS[chiave]?.tipo === 'azionario') quota += peso;
  }
  return quota;
}

export function terMedio(portafoglio) {
  return portafoglio.ter;
}
```

- [ ] **Step 4: Eseguire i test e verificare che passino**

Run: `node --test test/portafogli.test.js`
Expected: PASS, 8 test superati.

- [ ] **Step 5: Verificare la coerenza fra profili e simulazione**

Run: `node --input-type=module -e "Promise.all([import('./js/motore/portafogli.js'), import('./js/motore/montecarlo.js')]).then(([p, m]) => { for (const profilo of p.PROFILI) { const port = p.PORTAFOGLI[profilo.chiave][0]; const r = m.simula({ capitaleIniziale: 10000, anni: 10, allocazione: port.allocazione, terPortafoglio: port.ter, percorsi: 5000 }); console.log(profilo.nome, Math.round(r.valoreFinale.p10), Math.round(r.valoreFinale.p50), Math.round(r.valoreFinale.p90)); } })"`
Expected: la forbice p10-p90 si allarga passando da prudente ad aggressivo. Se non accade, le allocazioni non riflettono i profili e vanno corrette.

- [ ] **Step 6: Commit**

```bash
git add js/motore/portafogli.js test/portafogli.test.js
git commit -m "Profili di rischio e portafogli modello

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 10: Catalogo ETF

**Files:**
- Create: `js/dati/etf.js`
- Test: `test/etf.test.js`

**Interfaces:**
- Consumes: `ASSET_CLASS`.
- Produces: `CATALOGO_ETF` (array), `cercaEtf(testo) -> Etf[]`, `etfPerAssetClass(chiave) -> Etf[]`, `validaIsin(isin) -> boolean`.

`Etf`: `{ isin, ticker, nome, emittente, assetClass, ter, proventi: 'accumulazione'|'distribuzione', replica: 'fisica'|'campionamento'|'sintetica', valuta, coperturaValutaria: boolean, patrimonioMilioni, dataVerifica }`.

- [ ] **Step 1: Raccogliere e verificare i dati dei prodotti**

Circa 25 ETF UCITS quotati su Borsa Italiana, distribuiti fra: azionario globale sviluppato, azionario mondiale inclusi emergenti, S&P 500, Europa, mercati emergenti, obbligazionario governativo area euro, obbligazionario globale aggregato con copertura valutaria, monetario in euro, oro, e almeno tre multi-asset pronti all'uso.

Ogni ISIN, ogni TER e ogni politica dei proventi va letta dalla scheda del prodotto o dalla pagina dell'emittente. Il campo `dataVerifica` riporta la data di consultazione. Un prodotto di cui non si riesce a verificare i dati non entra nel catalogo.

- [ ] **Step 2: Scrivere il test che fallisce**

Creare `test/etf.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGO_ETF, cercaEtf, etfPerAssetClass, validaIsin } from '../js/dati/etf.js';
import { ASSET_CLASS } from '../js/dati/asset-class.js';

test('validaIsin accetta un ISIN corretto', () => {
  // La cifra di controllo segue l'algoritmo di Luhn sulle lettere convertite in numeri.
  assert.equal(validaIsin('IE00B4L5Y983'), true);
  assert.equal(validaIsin('US0378331005'), true);
});

test('validaIsin rifiuta ISIN malformati o con checksum errato', () => {
  assert.equal(validaIsin('IE00B4L5Y984'), false); // checksum sbagliato
  assert.equal(validaIsin('IE00B4L5Y98'), false);  // troppo corto
  assert.equal(validaIsin('1E00B4L5Y983'), false); // non inizia con due lettere
  assert.equal(validaIsin(''), false);
});

test('il catalogo ha una dimensione adeguata', () => {
  assert.ok(CATALOGO_ETF.length >= 20, `solo ${CATALOGO_ETF.length} prodotti`);
});

test('ogni ISIN del catalogo e valido e unico', () => {
  const visti = new Set();
  for (const etf of CATALOGO_ETF) {
    assert.ok(validaIsin(etf.isin), `ISIN non valido: ${etf.isin} (${etf.nome})`);
    assert.ok(!visti.has(etf.isin), `ISIN duplicato: ${etf.isin}`);
    visti.add(etf.isin);
  }
});

test('ogni ETF ha i campi richiesti con valori ammessi', () => {
  for (const etf of CATALOGO_ETF) {
    assert.ok(etf.nome.length > 5, `nome troppo breve: ${etf.nome}`);
    assert.ok(etf.emittente.length > 1);
    assert.ok(ASSET_CLASS[etf.assetClass], `asset class sconosciuta in ${etf.nome}: ${etf.assetClass}`);
    assert.ok(etf.ter >= 0 && etf.ter < 0.015, `TER implausibile per ${etf.nome}: ${etf.ter}`);
    assert.ok(['accumulazione', 'distribuzione'].includes(etf.proventi), `proventi non validi in ${etf.nome}`);
    assert.ok(['fisica', 'campionamento', 'sintetica'].includes(etf.replica), `replica non valida in ${etf.nome}`);
    assert.equal(typeof etf.coperturaValutaria, 'boolean');
    assert.ok(etf.patrimonioMilioni > 0);
    assert.match(etf.dataVerifica, /^\d{4}-\d{2}-\d{2}$/, `data di verifica mancante in ${etf.nome}`);
  }
});

test('tutte le asset class principali hanno almeno un prodotto', () => {
  for (const chiave of ['azionarioGlobale', 'obbligazionarioGovEur', 'monetarioEur', 'oro']) {
    assert.ok(etfPerAssetClass(chiave).length >= 1, `nessun prodotto per ${chiave}`);
  }
});

test('esistono sia prodotti ad accumulazione sia a distribuzione', () => {
  assert.ok(CATALOGO_ETF.some((e) => e.proventi === 'accumulazione'));
  assert.ok(CATALOGO_ETF.some((e) => e.proventi === 'distribuzione'));
});

test('cercaEtf trova per nome, ticker e ISIN, ignorando maiuscole', () => {
  const primo = CATALOGO_ETF[0];
  assert.ok(cercaEtf(primo.isin.toLowerCase()).some((e) => e.isin === primo.isin));
  assert.ok(cercaEtf(primo.ticker.toLowerCase()).some((e) => e.isin === primo.isin));
  const parola = primo.nome.split(' ')[0].toLowerCase();
  assert.ok(cercaEtf(parola).some((e) => e.isin === primo.isin));
});

test('cercaEtf con stringa vuota restituisce tutto il catalogo', () => {
  assert.equal(cercaEtf('').length, CATALOGO_ETF.length);
});
```

- [ ] **Step 3: Eseguire il test e verificare che fallisca**

Run: `node --test test/etf.test.js`
Expected: FAIL — modulo inesistente.

- [ ] **Step 4: Scrivere l'implementazione**

Creare `js/dati/etf.js`:

```js
// Catalogo di ETF UCITS quotati in Italia.
// Ogni voce è stata verificata sulla scheda del prodotto nella data indicata
// in dataVerifica. I dati degli ETF cambiano: il TER può essere rivisto e un
// fondo può essere fuso o chiuso. Vanno ricontrollati periodicamente.

export const CATALOGO_ETF = [
  // Una voce per prodotto, nella forma:
  // {
  //   isin: 'IE00B4L5Y983',
  //   ticker: 'SWDA',
  //   nome: 'iShares Core MSCI World UCITS ETF',
  //   emittente: 'iShares',
  //   assetClass: 'azionarioGlobale',
  //   ter: 0.002,
  //   proventi: 'accumulazione',
  //   replica: 'campionamento',
  //   valuta: 'USD',
  //   coperturaValutaria: false,
  //   patrimonioMilioni: 0,
  //   dataVerifica: '2026-09-20',
  // },
];

// Validazione dell'ISIN secondo lo standard ISO 6166: due lettere di paese,
// nove caratteri alfanumerici, una cifra di controllo calcolata con
// l'algoritmo di Luhn dopo aver convertito le lettere in numeri (A=10 ... Z=35).
export function validaIsin(isin) {
  if (typeof isin !== 'string') return false;
  if (!/^[A-Z]{2}[A-Z0-9]{9}\d$/.test(isin)) return false;

  let cifre = '';
  for (const carattere of isin.slice(0, 11)) {
    cifre += /\d/.test(carattere)
      ? carattere
      : String(carattere.charCodeAt(0) - 55);
  }

  let somma = 0;
  let raddoppia = true; // si parte dalla cifra più a destra del corpo
  for (let i = cifre.length - 1; i >= 0; i--) {
    let valore = Number(cifre[i]);
    if (raddoppia) {
      valore *= 2;
      if (valore > 9) valore -= 9;
    }
    somma += valore;
    raddoppia = !raddoppia;
  }

  const controllo = (10 - (somma % 10)) % 10;
  return controllo === Number(isin[11]);
}

export function etfPerAssetClass(chiave) {
  return CATALOGO_ETF.filter((etf) => etf.assetClass === chiave);
}

export function cercaEtf(testo) {
  const cercato = testo.trim().toLowerCase();
  if (cercato === '') return [...CATALOGO_ETF];
  return CATALOGO_ETF.filter((etf) =>
    etf.nome.toLowerCase().includes(cercato) ||
    etf.ticker.toLowerCase().includes(cercato) ||
    etf.isin.toLowerCase().includes(cercato) ||
    etf.emittente.toLowerCase().includes(cercato));
}
```

- [ ] **Step 5: Eseguire i test e verificare che passino**

Run: `node --test test/etf.test.js`
Expected: PASS, 9 test superati.

Se `validaIsin` boccia un ISIN che si ritiene corretto, il sospetto va prima al dato: un ISIN trascritto male fallisce il checksum, ed è esattamente ciò che il test deve intercettare. Verificare l'ISIN alla fonte prima di toccare l'algoritmo.

- [ ] **Step 6: Commit**

```bash
git add js/dati/etf.js test/etf.test.js
git commit -m "Catalogo ETF con validazione ISIN

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 11: Confronto fra accumulazione e distribuzione

**Files:**
- Create: `js/motore/proventi.js`
- Test: `test/proventi.test.js`

**Interfaces:**
- Consumes: `simula` da `js/motore/montecarlo.js`, `aliquotaMedia` e `applicaTer` da `js/motore/fiscalita.js`, `ASSET_CLASS` da `js/dati/asset-class.js`.
- Produces: `confrontaProventi(parametri) -> { accumulazione, distribuzione, differenza, differenzaPercentuale }` dove `parametri` accetta gli stessi campi di `simula` più `rendimentoDaDividendi` (frazione del rendimento annuo distribuita come dividendo, default 0,02).

Perché serve un modulo a parte: `simula` tratta il caso ad accumulazione, in cui l'imposta si paga solo alla vendita. Nel caso a distribuzione i proventi sono tassati ogni anno e il reinvestimento riparte da un importo già decurtato. È la stessa simulazione con una regola fiscale diversa applicata ogni anno, e la differenza su orizzonti lunghi è uno dei punti didattici centrali della specifica.

`accumulazione` e `distribuzione` hanno entrambi la forma `{ valoreFinale, impostePagate }`, con `valoreFinale` mediano sui percorsi simulati.

- [ ] **Step 1: Scrivere il test che fallisce**

Creare `test/proventi.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { confrontaProventi } from '../js/motore/proventi.js';

const BASE = {
  capitaleIniziale: 10000,
  versamentoMensile: 0,
  anni: 25,
  allocazione: { azionarioGlobale: 1 },
  terPortafoglio: 0.002,
  percorsi: 2000,
  seed: 777,
  rendimentoDaDividendi: 0.02,
};

test('su orizzonte lungo l accumulazione batte la distribuzione', () => {
  const r = confrontaProventi(BASE);
  assert.ok(r.accumulazione.valoreFinale > r.distribuzione.valoreFinale,
    'il rinvio dell imposta deve produrre un vantaggio');
  assert.ok(r.differenza > 0);
});

test('la differenza percentuale e coerente con i due valori', () => {
  const r = confrontaProventi(BASE);
  const attesa = r.differenza / r.distribuzione.valoreFinale;
  assert.ok(Math.abs(r.differenzaPercentuale - attesa) < 1e-9);
});

test('la distribuzione paga imposte ogni anno, l accumulazione solo alla fine', () => {
  const r = confrontaProventi(BASE);
  assert.ok(r.distribuzione.impostePagate > 0);
  assert.ok(r.accumulazione.impostePagate > 0);
});

test('senza dividendi le due politiche coincidono quasi del tutto', () => {
  const r = confrontaProventi({ ...BASE, rendimentoDaDividendi: 0 });
  const scarto = Math.abs(r.accumulazione.valoreFinale - r.distribuzione.valoreFinale);
  assert.ok(scarto / r.accumulazione.valoreFinale < 0.01,
    `scarto troppo ampio senza dividendi: ${scarto}`);
});

test('il vantaggio cresce con l orizzonte temporale', () => {
  const breve = confrontaProventi({ ...BASE, anni: 5 });
  const lungo = confrontaProventi({ ...BASE, anni: 30 });
  assert.ok(lungo.differenzaPercentuale > breve.differenzaPercentuale,
    'su 30 anni il vantaggio deve superare quello su 5 anni');
});

test('lo stesso seed produce lo stesso confronto', () => {
  assert.deepEqual(confrontaProventi(BASE), confrontaProventi(BASE));
});
```

- [ ] **Step 2: Eseguire il test e verificare che fallisca**

Run: `node --test test/proventi.test.js`
Expected: FAIL — modulo inesistente.

- [ ] **Step 3: Scrivere l'implementazione**

Creare `js/motore/proventi.js`. Il ramo ad accumulazione riusa `simula` così com'è. Il ramo a distribuzione ripercorre la stessa logica applicando ogni anno l'imposta sulla quota di rendimento distribuita:

```js
// Confronto fra ETF ad accumulazione e a distribuzione.
// Stessa identica strategia, stessa identica asset allocation: cambia solo
// quando si pagano le imposte. Su orizzonti lunghi la differenza è rilevante
// e nasce da un fatto semplice: l'imposta rinviata resta investita e rende.

import { simula } from './montecarlo.js';
import { aliquotaMedia } from './fiscalita.js';

const DIVIDENDI_DEFAULT = 0.02;

export function confrontaProventi(parametri) {
  const { rendimentoDaDividendi = DIVIDENDI_DEFAULT, ...comuni } = parametri;
  const aliquota = aliquotaMedia(comuni.allocazione);

  // Ramo ad accumulazione: imposta solo alla vendita finale.
  const accumulazione = simula({ ...comuni, applicaImposte: true });

  // Ramo a distribuzione: ogni anno la quota distribuita viene tassata e solo
  // il netto rimane investito. Alla fine si tassa la sola plusvalenza residua,
  // cioè quella non già distribuita.
  const distribuzione = simulaDistribuzione(comuni, rendimentoDaDividendi, aliquota);

  const differenza = accumulazione.valoreFinale.p50 - distribuzione.valoreFinale;

  return {
    accumulazione: {
      valoreFinale: accumulazione.valoreFinale.p50,
      impostePagate: accumulazione.valoreFinaleLordo.p50 - accumulazione.valoreFinale.p50,
    },
    distribuzione: {
      valoreFinale: distribuzione.valoreFinale,
      impostePagate: distribuzione.impostePagate,
    },
    differenza,
    differenzaPercentuale: differenza / distribuzione.valoreFinale,
  };
}
```

`simulaDistribuzione` va implementata nello stesso file riusando il motore Monte Carlo con lo stesso seed, così che i due rami affrontino esattamente gli stessi scenari di mercato e la differenza misurata sia solo fiscale. Se ciò richiede di esporre da `montecarlo.js` la generazione dei rendimenti, aggiungere lì un export dedicato anziché duplicare la logica: la duplicazione farebbe divergere i due rami al primo cambiamento.

- [ ] **Step 4: Eseguire i test e verificare che passino**

Run: `node --test test/proventi.test.js`
Expected: PASS, 6 test superati.

- [ ] **Step 5: Verificare che non abbia rotto il Monte Carlo**

Run: `node --test test/montecarlo.test.js`
Expected: PASS, gli stessi 14 test di prima. Se il Task 3 ha richiesto modifiche a `montecarlo.js`, questa verifica ne accerta la non regressione.

- [ ] **Step 6: Commit**

```bash
git add js/motore/proventi.js test/proventi.test.js js/motore/montecarlo.js
git commit -m "Confronto fiscale fra ETF ad accumulazione e a distribuzione

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### Task 12: Verifica complessiva della fase

**Files:**
- Create: `README.md`

**Interfaces:**
- Consumes: tutti i moduli della fase.
- Produces: niente codice nuovo; chiude la fase con una verifica d'insieme.

- [ ] **Step 1: Eseguire tutta la suite di test**

Run: `npm test`
Expected: tutti i file di test passano, zero fallimenti. Riportare il numero totale di test superati.

- [ ] **Step 2: Verificare che nessun file superi le 300 righe**

Run: `find js test -name '*.js' -exec wc -l {} + | sort -rn | head -20`
Expected: nessun file sopra 300 righe. Se ce n'è uno, dividerlo per responsabilità e rieseguire i test.

- [ ] **Step 3: Verificare che nessun modulo usi API del browser**

Run: `grep -rn "document\.\|window\.\|localStorage" js/motore js/dati || echo "nessun uso di API del browser"`
Expected: stampa `nessun uso di API del browser`. Motore e dati devono restare eseguibili sotto Node.

- [ ] **Step 4: Scrivere il README**

Creare `README.md` con: cos'è InvestIA in tre righe, come avviarlo in locale (doppio click su `avvia.bat`), come lanciare i test (`npm test`), come pubblicarlo su un hosting statico (copiare la cartella), la nota che la chiave API resta nel browser dell'utente, e il disclaimer che si tratta di uno strumento didattico e non di consulenza finanziaria.

- [ ] **Step 5: Commit**

```bash
git add README.md
git commit -m "README e chiusura della fase 1: motore di calcolo completo

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

## Cosa resta fuori da questa fase

La fase 2 costruirà l'interfaccia (grafici SVG, simulatore interattivo, percorso guidato, catalogo, enciclopedia) sopra questo motore. La fase 3 aggiungerà lo strato provider AI e le quattro funzioni dell'agente.

Due elementi previsti dalla specifica sono rimandati alla fase 2 per un motivo preciso:

- `js/percorso/profilo.js`, che calcola il profilo di rischio a partire dalle risposte, insieme al test che verifica la regola "il profilo è il minore fra tolleranza e capacità". Dipende dalla forma delle domande, che si definisce costruendo il questionario. Questa fase produce solo l'elenco dei profili e i portafogli associati (Task 9), cioè il punto d'arrivo di quel calcolo.
- `js/dati/glossario.js`, perché la sua struttura dipende da come i termini vengono agganciati al testo.

Alla fine di questa fase il progetto non ha ancora nulla da mostrare in un browser: ha un motore di calcolo completo, verificato da test eseguibili con un solo comando. È la base su cui tutto il resto poggia, e l'unica parte del progetto in cui un errore silenzioso produrrebbe numeri sbagliati dall'aspetto credibile.

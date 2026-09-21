# InvestIA — Fase 2: interfaccia — Piano di implementazione

**Goal:** Costruire l'interfaccia completa di InvestIA — impalcatura HTML/CSS,
router di sezione, stato persistente, glossario, grafici SVG e le tre sezioni
interattive principali (Percorso, Simulatore, Catalogo/Impara) — sopra il motore
completato in fase 1.

**Spec:** `docs/superpowers/specs/2026-09-20-investia-design.md`
**Fase 1 (completata):** motore di calcolo e dati, 90 test verdi.

## Global Constraints

- Nessuna build step, nessun `npm install`, nessuna dipendenza da CDN.
- JavaScript a moduli ES nativi; nessun transpiler.
- Grafici in SVG generato a runtime, senza librerie esterne.
- Nessun file supera ~300 righe.
- Nomi e commenti in italiano; termini tecnici consolidati restano in originale.
- I moduli `ui/` e `app.js` possono toccare il DOM; `dati/`, `percorso/profilo.js`
  e la logica di `grafici.js` restano puri e testabili sotto Node.
- La parte visiva si verifica nel browser; la logica testabile ha test sotto Node.
- Ogni task termina con un commit il cui messaggio finisce con:
  `Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>`

## Struttura dei file prodotti

| File | Responsabilità |
|---|---|
| `index.html` | Unica pagina, sezioni, barra di navigazione |
| `css/stile.css` | Tema chiaro/scuro, layout responsive, tipografia |
| `js/stato.js` | Stato utente + persistenza localStorage + pub/sub |
| `js/app.js` | Router di sezione, wiring, inizializzazione |
| `js/dati/glossario.js` | Voci dell'enciclopedia |
| `js/percorso/questionario.js` | Definizione delle 5 tappe |
| `js/percorso/profilo.js` | Punteggio -> profilo di rischio (minore tra tolleranza e capacità) |
| `js/ui/grafici.js` | fan chart, torta, drawdown, confronto, accumulazione/distribuzione |
| `js/ui/componenti.js` | slider, schede, tooltip del glossario |
| `test/glossario.test.js` | Voci minime presenti e ben formate |
| `test/profilo.test.js` | Regola del minore tolleranza/capacità |
| `test/grafici.test.js` | SVG ben formato, dimensioni, fan chart coerente |

## Ordine di lavoro

1. **Task 1 — Glossario** (`js/dati/glossario.js` + test): 19 voci minime
   indicate dalla spec, ognuna con `termine` e `definizione`.
2. **Task 2 — Profilo** (`js/percorso/profilo.js` + test): punteggio dalle
   risposte -> profilo, con la regola "il profilo è il minore fra tolleranza e
   capacità".
3. **Task 3 — Grafici SVG** (`js/ui/grafici.js` + test): funzioni pure che
   restituiscono stringhe SVG per fan chart, torta, drawdown, confronto tra
   portafogli e confronto accumulazione/distribuzione. Accessibili senza colore
   (pattern/tratteggio oltre alla tinta).
4. **Task 4 — Stato** (`js/stato.js`): store con pub/sub e persistenza
   localStorage, stato iniziale con tutti i campi usati dalle sezioni.
5. **Task 5 — Questionario** (`js/percorso/questionario.js`): 5 tappe con
   domande, opzioni e punteggi.
6. **Task 6 — Componenti UI** (`js/ui/componenti.js`): slider, scheda,
   tooltip glossario, fan chart interattivo (wrapper DOM).
7. **Task 7 — Impalcatura e router** (`index.html`, `css/stile.css`,
   `js/app.js`): sezioni Percorso, Simulatore, Portafogli, Catalogo, Impara,
   Agente AI (segnaposto per fase 3), Impostazioni (segnaposto per fase 3),
   navigazione, tema chiaro/scuro, disclaimer permanente.
8. **Task 8 — Sezioni interattive**: Percorso guidato completo, Simulatore
   libero, Catalogo + Impara (enciclopedia). Wiring con stato e grafici.
9. **Task 9 — Rifinitura**: mobile, accessibilità, verifica finale e commit.

## Fuori scope (fase 3)

Strato provider AI (`js/ai/*`), impostazioni della chiave API, e le quattro
funzioni dell'agente (tutor, audit, commento automatico, confronto strumenti).
Le sezioni Agente AI e Impostazioni sono segnaposto che dichiarano la non
disponibilità finché non è configurata la fase 3.

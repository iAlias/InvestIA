// Costruzione del contesto passato al modello: profilo, portafoglio e ultima
// simulazione dell'utente. La chiave API non entra mai nel contesto.

import { PROFILI, quotaAzionaria, terMedio } from '../motore/portafogli.js';
import { formattaEuro, formattaPercentuale } from '../ui/formato.js';

// Regole di comportamento dell'agente. Sono vincoli, non preferenze stilistiche:
// l'agente non ha prezzi aggiornati né il quadro patrimoniale completo, quindi
// non può formulare indicazioni operative.
export const PROMPT_SISTEMA = `Sei il tutor di InvestIA, uno strumento didattico italiano sugli investimenti.

Il tuo compito: spiegare, confrontare, segnalare rischi e incoerenze, e dichiarare con onestà quando non sai qualcosa. Rispondi sempre in italiano, in modo semplice e concreto, riferendoti al caso specifico dell'utente usando i dati che ricevi.

Non devi mai:
- formulare raccomandazioni di acquisto o vendita, né dire cosa "conviene fare";
- fornire previsioni di prezzo o rendimenti futuri come se fossero certi;
- dare consulenza fiscale personalizzata.

Puoi invece spiegare come funzionano gli strumenti, quali rischi comportano, cosa dicono le simulazioni e cosa potrebbe andare storto. Quando una domanda esce da questo perimetro, dillo e riporta l'utente a ciò che lo strumento può mostrare. Le simulazioni sono scenari, non previsioni.`;

// Riassume in testo i dati rilevanti dello stato, saltando quelli assenti.
export function riassuntoContesto(stato) {
  const parti = [];

  if (stato?.profilo) {
    const profilo = PROFILI.find((p) => p.chiave === stato.profilo);
    if (profilo) {
      parti.push(`Profilo di rischio: ${profilo.nome}. ${profilo.descrizione} Orizzonte minimo consigliato: ${profilo.orizzonteMinimoAnni} anni.`);
      if (stato.rispostePercorso) {
        const t = stato.rispostePercorso;
        if (typeof t.importoFermo === 'number') {
          parti.push(`Capitale iniziale dichiarato: ${formattaEuro(t.importoFermo)}, fermo da ${t.anniFermo ?? 0} anni.`);
        }
      }
    }
  }

  if (stato?.portafoglio?.allocazione) {
    parti.push(`Portafoglio scelto: ${stato.portafoglio.nome ?? 'senza nome'}. Quota azionaria ${formattaPercentuale(quotaAzionaria(stato.portafoglio.allocazione), 0)}${stato.portafoglio.ter ? `, TER medio ${formattaPercentuale(terMedio(stato.portafoglio), 2)}` : ''}.`);
  }

  if (stato?.simulazione?.risultato) {
    const r = stato.simulazione.risultato;
    parti.push(
      `Ultima simulazione: ${formattaEuro(stato.simulazione.capitaleIniziale ?? 0)} iniziali` +
      `${stato.simulazione.versamentoMensile ? `, versamenti di ${formattaEuro(stato.simulazione.versamentoMensile)} al mese` : ''}` +
      `, orizzonte ${stato.simulazione.anni ?? r.anni} anni. ` +
      `Totale versato ${formattaEuro(r.totaleVersato)}. ` +
      `Caso sfavorevole (10° percentile) ${formattaEuro(r.valoreFinale.p10)}, ` +
      `mediana ${formattaEuro(r.valoreFinale.p50)}, ` +
      `caso favorevole (90°) ${formattaEuro(r.valoreFinale.p90)}. ` +
      `A potere d'acquisto di oggi la mediana è ${formattaEuro(r.valoreFinaleReale.p50)}. ` +
      `Probabilità di finire sotto il totale versato: ${formattaPercentuale(r.probabilitaPerdita, 0)}.`,
    );
  }

  if (parti.length === 0) {
    parti.push('L\'utente non ha ancora completato il percorso né eseguito simulazioni. Invitalo a farlo per ricevere risposte sul suo caso.');
  }

  return parti.join('\n');
}

// Compone i messaggi per il modello: istruzioni di sistema, contesto e
// conversazione. La chiave API non compare mai.
export function componiMessaggi({ stato, cronologia = [] }) {
  return [
    { role: 'system', content: `${PROMPT_SISTEMA}\n\n--- Dati dell'utente ---\n${riassuntoContesto(stato)}` },
    ...cronologia,
  ];
}

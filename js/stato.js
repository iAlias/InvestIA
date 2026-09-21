// Stato dell'utente: un unico oggetto serializzato in localStorage.
// Le sezioni si iscrivono ai cambiamenti tramite `iscriviti` e non scrivono
// mai nel DOM di un altro modulo: ognuna aggiorna solo la propria area.

const CHIAVE_LOCALSTORAGE = 'investia-stato-v1';

export const STATO_INIZIALE = {
  profilo: null,          // chiave del profilo di rischio scelto nel percorso
  rispostePercorso: null, // risposte del questionario
  simulazione: null,      // ultimi parametri e risultato della simulazione
  portafoglio: null,      // portafoglio selezionato (nome e allocazione)
  tema: 'chiaro',         // 'chiaro' | 'scuro'
  ai: {
    provider: 'openai',
    modello: '',
    chiave: '',
    endpoint: '',
  },
};

let stato = carica();

let iscritti = new Set();

// Restituisce una copia profonda dello stato corrente (mai l'oggetto interno).
export function leggiStato() {
  return JSON.parse(JSON.stringify(stato));
}

// Aggiorna una parte dello stato e notifica gli iscritti.
export function aggiornaStato(patch) {
  stato = { ...stato, ...patch };
  salva();
  notifica();
}

// Registra un listener chiamato a ogni aggiornamento con lo stato aggiornato.
export function iscriviti(listener) {
  iscritti.add(listener);
  return () => iscritti.delete(listener);
}

// Riporta lo stato ai valori iniziali (mantiene il tema scelto).
export function azzeraStato() {
  const tema = stato.tema;
  stato = { ...STATO_INIZIALE, tema };
  salva();
  notifica();
}

function notifica() {
  const copia = leggiStato();
  for (const listener of iscritti) listener(copia);
}

function salva() {
  try {
    localStorage.setItem(CHIAVE_LOCALSTORAGE, JSON.stringify(stato));
  } catch {
    // localStorage non disponibile (es. navigazione privata): si prosegue
    // senza persistenza, l'app resta funzionante in memoria.
  }
}

function carica() {
  try {
    const salvato = localStorage.getItem(CHIAVE_LOCALSTORAGE);
    if (!salvato) return { ...STATO_INIZIALE };
    const dati = JSON.parse(salvato);
    return { ...STATO_INIZIALE, ...dati, ai: { ...STATO_INIZIALE.ai, ...(dati.ai ?? {}) } };
  } catch {
    return { ...STATO_INIZIALE };
  }
}

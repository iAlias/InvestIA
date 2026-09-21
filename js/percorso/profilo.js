// Calcolo del profilo di rischio a partire dalle risposte del questionario.
// La regola fondamentale: il profilo è il minore fra la tolleranza (quanto
// rischio sopporti emotivamente) e la capacità (quanto rischio puoi
// permetterti). Un solo anello debole tira giù il profilo intero.

import { PROFILI } from '../motore/portafogli.js';

const LIVELLO_MIN = 0;
const LIVELLO_MAX = PROFILI.length - 1;

// `risposte` ha la forma `{ tolleranza: number, capacita: number }`, con
// valori fra 0 e PROFILI.length - 1. Restituisce il profilo risultante con il
// fattore che lo ha determinato, così l'interfaccia può spiegare il perché.
export function calcolaProfilo(risposte) {
  const tolleranza = limita(risposte.tolleranza);
  const capacita = limita(risposte.capacita);
  const livello = Math.min(tolleranza, capacita);

  return {
    chiave: PROFILI[livello].chiave,
    nome: PROFILI[livello].nome,
    livello,
    tolleranza,
    capacita,
    limitatoDa: tolleranza <= capacita ? 'tolleranza' : 'capacita',
  };
}

// Riduce una capacità composta da più risposte (fondo di emergenza, stabilità
// del reddito, debiti) al suo livello: il più basso dei singoli livelli.
// Una persona è capace solo quanto il suo anello più debole.
export function livelloCapacita(componenti) {
  const livelli = componenti.map((v) => limita(v));
  return livelli.length === 0 ? LIVELLO_MIN : Math.min(...livelli);
}

function limita(valore) {
  if (typeof valore !== 'number' || Number.isNaN(valore)) return LIVELLO_MIN;
  return Math.min(LIVELLO_MAX, Math.max(LIVELLO_MIN, Math.round(valore)));
}

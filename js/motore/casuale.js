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

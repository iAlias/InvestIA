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

// Formattazione dei numeri secondo le convenzioni italiane.
// Separatore delle migliaia: punto. Separatore decimale: virgola.

const LOCALE = 'it-IT';

export function formattaEuro(valore, decimali = 0) {
  const numero = new Intl.NumberFormat(LOCALE, {
    useGrouping: true,
    minimumFractionDigits: decimali,
    maximumFractionDigits: decimali,
  }).format(valore);
  return `${numero} €`;
}

export function formattaPercentuale(frazione, decimali = 1) {
  const numero = new Intl.NumberFormat(LOCALE, {
    useGrouping: true,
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
    useGrouping: true,
    minimumFractionDigits: decimali,
    maximumFractionDigits: decimali,
  }).format(valore);
}

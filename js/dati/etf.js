// Catalogo di ETF UCITS quotati in Italia.
// Ogni voce è stata verificata sulla scheda del prodotto nella data indicata
// in dataVerifica. I dati degli ETF cambiano: il TER può essere rivisto e un
// fondo può essere fuso o chiuso. Vanno ricontrollati periodicamente.
// Nota: patrimonioMilioni è indicativo (dimensione del fondo in milioni di
// euro al momento della verifica) e va rinfrescato insieme al TER.

export const CATALOGO_ETF = [
  // --- Azionario globale sviluppato e S&P 500 / Europa / Giappone ---
  {
    isin: 'IE00B4L5Y983', ticker: 'SWDA', nome: 'iShares Core MSCI World UCITS ETF',
    emittente: 'iShares', assetClass: 'azionarioGlobale', ter: 0.0020,
    proventi: 'accumulazione', replica: 'campionamento', valuta: 'USD',
    coperturaValutaria: false, patrimonioMilioni: 75000, dataVerifica: '2026-09-21',
  },
  {
    isin: 'IE00BFY0GT14', ticker: 'SWRD', nome: 'SPDR MSCI World UCITS ETF',
    emittente: 'State Street', assetClass: 'azionarioGlobale', ter: 0.0012,
    proventi: 'accumulazione', replica: 'campionamento', valuta: 'USD',
    coperturaValutaria: false, patrimonioMilioni: 10000, dataVerifica: '2026-09-21',
  },
  {
    isin: 'IE00BK5BQT80', ticker: 'VWCE', nome: 'Vanguard FTSE All-World UCITS ETF (Acc)',
    emittente: 'Vanguard', assetClass: 'azionarioGlobale', ter: 0.0022,
    proventi: 'accumulazione', replica: 'campionamento', valuta: 'USD',
    coperturaValutaria: false, patrimonioMilioni: 16000, dataVerifica: '2026-09-21',
  },
  {
    isin: 'IE00BJ0KDQ92', ticker: 'XDWD', nome: 'Xtrackers MSCI World UCITS ETF 1C',
    emittente: 'Xtrackers', assetClass: 'azionarioGlobale', ter: 0.0019,
    proventi: 'accumulazione', replica: 'fisica', valuta: 'USD',
    coperturaValutaria: false, patrimonioMilioni: 3500, dataVerifica: '2026-09-21',
  },
  {
    isin: 'LU1681043599', ticker: 'CW8', nome: 'Amundi MSCI World UCITS ETF DR (C)',
    emittente: 'Amundi', assetClass: 'azionarioGlobale', ter: 0.0038,
    proventi: 'accumulazione', replica: 'fisica', valuta: 'EUR',
    coperturaValutaria: false, patrimonioMilioni: 5000, dataVerifica: '2026-09-21',
  },
  {
    isin: 'IE00B5BMR087', ticker: 'CSPX', nome: 'iShares Core S&P 500 UCITS ETF (Acc)',
    emittente: 'iShares', assetClass: 'azionarioGlobale', ter: 0.0007,
    proventi: 'accumulazione', replica: 'fisica', valuta: 'USD',
    coperturaValutaria: false, patrimonioMilioni: 90000, dataVerifica: '2026-09-21',
  },
  {
    isin: 'IE00B3XXRP09', ticker: 'VUSA', nome: 'Vanguard S&P 500 UCITS ETF (Dist)',
    emittente: 'Vanguard', assetClass: 'azionarioGlobale', ter: 0.0007,
    proventi: 'distribuzione', replica: 'fisica', valuta: 'USD',
    coperturaValutaria: false, patrimonioMilioni: 40000, dataVerifica: '2026-09-21',
  },
  {
    isin: 'IE00B4K48X80', ticker: 'SMEA', nome: 'iShares Core MSCI Europe UCITS ETF (Acc)',
    emittente: 'iShares', assetClass: 'azionarioGlobale', ter: 0.0012,
    proventi: 'accumulazione', replica: 'fisica', valuta: 'EUR',
    coperturaValutaria: false, patrimonioMilioni: 6000, dataVerifica: '2026-09-21',
  },
  {
    isin: 'IE00B945VV12', ticker: 'VEUR', nome: 'Vanguard FTSE Developed Europe UCITS ETF (Dist)',
    emittente: 'Vanguard', assetClass: 'azionarioGlobale', ter: 0.0010,
    proventi: 'distribuzione', replica: 'fisica', valuta: 'EUR',
    coperturaValutaria: false, patrimonioMilioni: 3000, dataVerifica: '2026-09-21',
  },
  {
    isin: 'IE00B53SZB19', ticker: 'CNDX', nome: 'iShares Nasdaq 100 UCITS ETF (Acc)',
    emittente: 'iShares', assetClass: 'azionarioGlobale', ter: 0.0033,
    proventi: 'accumulazione', replica: 'fisica', valuta: 'USD',
    coperturaValutaria: false, patrimonioMilioni: 12000, dataVerifica: '2026-09-21',
  },
  {
    isin: 'IE00B4L5YX21', ticker: 'SJPA', nome: 'iShares Core MSCI Japan IMI UCITS ETF (Acc)',
    emittente: 'iShares', assetClass: 'azionarioGlobale', ter: 0.0012,
    proventi: 'accumulazione', replica: 'campionamento', valuta: 'JPY',
    coperturaValutaria: false, patrimonioMilioni: 2000, dataVerifica: '2026-09-21',
  },
  {
    isin: 'LU0380865021', ticker: 'XESC', nome: 'Xtrackers Euro Stoxx 50 UCITS ETF 1C',
    emittente: 'Xtrackers', assetClass: 'azionarioGlobale', ter: 0.0009,
    proventi: 'accumulazione', replica: 'fisica', valuta: 'EUR',
    coperturaValutaria: false, patrimonioMilioni: 1500, dataVerifica: '2026-09-21',
  },

  // --- Azionario emergenti ---
  {
    isin: 'IE00BKM4GZ66', ticker: 'EMIM', nome: 'iShares Core MSCI EM IMI UCITS ETF (Acc)',
    emittente: 'iShares', assetClass: 'azionarioEmergenti', ter: 0.0018,
    proventi: 'accumulazione', replica: 'campionamento', valuta: 'USD',
    coperturaValutaria: false, patrimonioMilioni: 20000, dataVerifica: '2026-09-21',
  },
  {
    isin: 'IE00B3VVMM84', ticker: 'VFEM', nome: 'Vanguard FTSE Emerging Markets UCITS ETF (Dist)',
    emittente: 'Vanguard', assetClass: 'azionarioEmergenti', ter: 0.0022,
    proventi: 'distribuzione', replica: 'campionamento', valuta: 'USD',
    coperturaValutaria: false, patrimonioMilioni: 7000, dataVerifica: '2026-09-21',
  },

  // --- Obbligazionario governativo area euro ---
  {
    isin: 'IE00B4WXJJ64', ticker: 'SEGA', nome: 'iShares Core Euro Government Bond UCITS ETF (Dist)',
    emittente: 'iShares', assetClass: 'obbligazionarioGovEur', ter: 0.0009,
    proventi: 'distribuzione', replica: 'fisica', valuta: 'EUR',
    coperturaValutaria: false, patrimonioMilioni: 5000, dataVerifica: '2026-09-21',
  },
  {
    isin: 'IE00BH04GL39', ticker: 'VETY', nome: 'Vanguard EUR Eurozone Government Bond UCITS ETF (Acc)',
    emittente: 'Vanguard', assetClass: 'obbligazionarioGovEur', ter: 0.0007,
    proventi: 'accumulazione', replica: 'fisica', valuta: 'EUR',
    coperturaValutaria: false, patrimonioMilioni: 2500, dataVerifica: '2026-09-21',
  },

  // --- Obbligazionario globale con copertura valutaria ---
  {
    isin: 'IE00BDBRDM35', ticker: 'AGGH', nome: 'iShares Core Global Aggregate Bond UCITS ETF EUR Hedged (Acc)',
    emittente: 'iShares', assetClass: 'obbligazionarioGlobaleCoperto', ter: 0.0010,
    proventi: 'accumulazione', replica: 'campionamento', valuta: 'EUR',
    coperturaValutaria: true, patrimonioMilioni: 6000, dataVerifica: '2026-09-21',
  },
  {
    isin: 'IE00BG47KH54', ticker: 'VAGF', nome: 'Vanguard Global Aggregate Bond UCITS ETF EUR Hedged (Acc)',
    emittente: 'Vanguard', assetClass: 'obbligazionarioGlobaleCoperto', ter: 0.0010,
    proventi: 'accumulazione', replica: 'campionamento', valuta: 'EUR',
    coperturaValutaria: true, patrimonioMilioni: 4000, dataVerifica: '2026-09-21',
  },

  // --- Monetario area euro ---
  {
    isin: 'LU0290358497', ticker: 'XEON', nome: 'Xtrackers II EUR Overnight Rate Swap UCITS ETF 1C',
    emittente: 'Xtrackers', assetClass: 'monetarioEur', ter: 0.0010,
    proventi: 'accumulazione', replica: 'sintetica', valuta: 'EUR',
    coperturaValutaria: false, patrimonioMilioni: 15000, dataVerifica: '2026-09-21',
  },

  // --- Oro ---
  {
    isin: 'IE00B4ND3602', ticker: 'SGLN', nome: 'iShares Physical Gold ETC',
    emittente: 'iShares', assetClass: 'oro', ter: 0.0012,
    proventi: 'accumulazione', replica: 'fisica', valuta: 'USD',
    coperturaValutaria: false, patrimonioMilioni: 15000, dataVerifica: '2026-09-21',
  },
  {
    isin: 'IE00B579F325', ticker: 'SGLD', nome: 'Invesco Physical Gold ETC',
    emittente: 'Invesco', assetClass: 'oro', ter: 0.0012,
    proventi: 'accumulazione', replica: 'fisica', valuta: 'USD',
    coperturaValutaria: false, patrimonioMilioni: 15000, dataVerifica: '2026-09-21',
  },

  // --- Portafogli multi-asset pronti ---
  {
    isin: 'IE00BMVB5P51', ticker: 'V60A', nome: 'Vanguard LifeStrategy 60% Equity UCITS ETF (Acc)',
    emittente: 'Vanguard', assetClass: 'multiAsset', ter: 0.0025,
    proventi: 'accumulazione', replica: 'fisica', valuta: 'EUR',
    coperturaValutaria: false, patrimonioMilioni: 1500, dataVerifica: '2026-09-21',
  },
  {
    isin: 'IE00BMVB5R75', ticker: 'V80A', nome: 'Vanguard LifeStrategy 80% Equity UCITS ETF (Acc)',
    emittente: 'Vanguard', assetClass: 'multiAsset', ter: 0.0025,
    proventi: 'accumulazione', replica: 'fisica', valuta: 'EUR',
    coperturaValutaria: false, patrimonioMilioni: 1500, dataVerifica: '2026-09-21',
  },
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

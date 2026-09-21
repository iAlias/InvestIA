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

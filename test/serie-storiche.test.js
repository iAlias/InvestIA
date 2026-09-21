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

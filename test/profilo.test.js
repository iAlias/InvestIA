import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcolaProfilo, livelloCapacita } from '../js/percorso/profilo.js';
import { PROFILI } from '../js/motore/portafogli.js';

test('il profilo e sempre il minore fra tolleranza e capacita', () => {
  // tolleranza alta, capacità bassa -> vince la capacità (basso)
  assert.equal(calcolaProfilo({ tolleranza: 3, capacita: 1 }).chiave, PROFILI[1].chiave);
  // tolleranza bassa, capacità alta -> vince la tolleranza (basso)
  assert.equal(calcolaProfilo({ tolleranza: 1, capacita: 3 }).chiave, PROFILI[1].chiave);
  // entrambe alte -> aggressivo
  assert.equal(calcolaProfilo({ tolleranza: 3, capacita: 3 }).chiave, PROFILI[3].chiave);
  // entrambe basse -> prudente
  assert.equal(calcolaProfilo({ tolleranza: 0, capacita: 0 }).chiave, PROFILI[0].chiave);
});

test('il fattore limitante e indicato correttamente', () => {
  assert.equal(calcolaProfilo({ tolleranza: 2, capacita: 0 }).limitatoDa, 'capacita');
  assert.equal(calcolaProfilo({ tolleranza: 0, capacita: 2 }).limitatoDa, 'tolleranza');
});

test('a parita di punteggio il livello coincide con entrambi', () => {
  const r = calcolaProfilo({ tolleranza: 2, capacita: 2 });
  assert.equal(r.livello, 2);
  assert.equal(r.chiave, PROFILI[2].chiave);
});

test('valori fuori intervallo vengono limitati', () => {
  assert.equal(calcolaProfilo({ tolleranza: 99, capacita: 99 }).chiave, PROFILI[3].chiave);
  assert.equal(calcolaProfilo({ tolleranza: -5, capacita: -5 }).chiave, PROFILI[0].chiave);
  assert.equal(calcolaProfilo({ tolleranza: 1.6, capacita: 2 }).livello, 2);
});

test('valori mancanti o non numerici contano come minimo', () => {
  assert.equal(calcolaProfilo({ tolleranza: NaN, capacita: 3 }).chiave, PROFILI[0].chiave);
  assert.equal(calcolaProfilo({ tolleranza: undefined, capacita: 2 }).chiave, PROFILI[0].chiave);
});

test('livelloCapacita prende il piu basso dei componenti', () => {
  assert.equal(livelloCapacita([3, 3, 3]), 3);
  assert.equal(livelloCapacita([3, 1, 2]), 1);
  assert.equal(livelloCapacita([0, 3, 3]), 0);
  assert.equal(livelloCapacita([]), 0);
});

test('il profilo risultante esiste sempre nel catalogo PROFILI', () => {
  for (let t = 0; t < PROFILI.length; t++) {
    for (let c = 0; c < PROFILI.length; c++) {
      const r = calcolaProfilo({ tolleranza: t, capacita: c });
      assert.ok(PROFILI.some((p) => p.chiave === r.chiave), `chiave sconosciuta ${r.chiave}`);
    }
  }
});

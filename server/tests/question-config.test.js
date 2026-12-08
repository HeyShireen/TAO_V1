// Cascade projet -> lot des seuils d'écart et des cases « Poser ces questions ».
//
// Ces règles décident à la fois QUELLES questions sont générées et QUELLES
// couleurs sont affichées dans les tableaux et les exports. Elles étaient
// recopiées dans routes/questions/config.js et absentes de
// routes/exports/index.js, d'où des couleurs divergentes entre l'écran et le
// classeur : d'où ce test sur la source unique.

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LOT_THRESHOLDS,
  effectiveThresholds,
  effectiveAskQuestions
} from '../src/app/utils/question-config.js';

test('sans configuration, les seuils retombent sur les valeurs par defaut', () => {
  const seuils = effectiveThresholds({}, {});
  assert.equal(seuils.qty_low_threshold, DEFAULT_LOT_THRESHOLDS.qty_low_threshold);
  assert.equal(seuils.amount_very_high_threshold, 25);
  assert.equal(seuils.qty_low_threshold_override, false);
});

test('les seuils du projet s appliquent quand le lot ne surcharge pas', () => {
  const seuils = effectiveThresholds({ qty_low_threshold: 3 }, {});
  assert.equal(seuils.qty_low_threshold, 3);
});

test('une valeur de lot SANS drapeau override est ignoree', () => {
  // C'est exactement le bug des exports : ils lisaient lot_threshold_config
  // brut, donc une valeur residuelle du lot ecrasait les seuils du projet.
  const seuils = effectiveThresholds(
    { qty_low_threshold: 3 },
    { qty_low_threshold: 42, qty_low_threshold_override: false }
  );
  assert.equal(seuils.qty_low_threshold, 3);
});

test('une valeur de lot AVEC drapeau override gagne', () => {
  const seuils = effectiveThresholds(
    { qty_low_threshold: 3 },
    { qty_low_threshold: 42, qty_low_threshold_override: true }
  );
  assert.equal(seuils.qty_low_threshold, 42);
  assert.equal(seuils.qty_low_threshold_override, true);
});

test('les seuils NUMERIC arrivant en string sont convertis', () => {
  // node-postgres renvoie les colonnes NUMERIC en string.
  const seuils = effectiveThresholds({ price_high_threshold: '7.5' }, {});
  assert.equal(seuils.price_high_threshold, 7.5);
});

test('un seuil negatif est ramene a zero', () => {
  const seuils = effectiveThresholds({ price_high_threshold: -12 }, {});
  assert.equal(seuils.price_high_threshold, 0);
});

test('toutes les categories de questions sont posees par defaut', () => {
  const ask = effectiveAskQuestions({}, {});
  assert.equal(ask.ask_questions_qty, true);
  assert.equal(ask.ask_questions_unanswered, true);
  assert.equal(ask.ask_questions_unit_mismatch, true);
  assert.equal(ask.ask_questions_offer_amount_mismatch, true);
});

test('une categorie decochee au projet est decochee pour le lot', () => {
  const ask = effectiveAskQuestions({ ask_questions_price: false }, {});
  assert.equal(ask.ask_questions_price, false);
  assert.equal(ask.ask_questions_qty, true);
});

test('un lot peut decocher une categorie cochee au projet', () => {
  const ask = effectiveAskQuestions(
    { ask_questions_amount: true },
    { ask_questions_amount: false, ask_questions_amount_override: true }
  );
  assert.equal(ask.ask_questions_amount, false);
  assert.equal(ask.ask_questions_amount_override, true);
});

test('un lot peut recocher une categorie decochee au projet', () => {
  const ask = effectiveAskQuestions(
    { ask_questions_amount: false },
    { ask_questions_amount: true, ask_questions_amount_override: true }
  );
  assert.equal(ask.ask_questions_amount, true);
});

test('une valeur de lot SANS drapeau override est ignoree aussi pour les cases', () => {
  const ask = effectiveAskQuestions(
    { ask_questions_qty: true },
    { ask_questions_qty: false, ask_questions_qty_override: false }
  );
  assert.equal(ask.ask_questions_qty, true);
});

/* ===== Legende du classeur comparatif (routes/exports) =====
   Une categorie decochee ne doit plus etre coloriee dans l'export, sinon la
   legende annonce des couleurs absentes du tableau. */

const { getQuestionLegendRows, getQuestionLegendSpecialRows } =
  await import('../src/app/routes/exports/index.js');

const SEUILS_EXPORT = effectiveThresholds({}, {});

test('legende export : toutes les metriques sont teintees par defaut', () => {
  const lignes = getQuestionLegendRows(SEUILS_EXPORT, {});
  assert.equal(lignes.length, 4);
  for (const ligne of lignes) {
    assert.equal(ligne.cells.length, 3);
    for (const cellule of ligne.cells) {
      assert.ok(cellule.bg, 'chaque colonne garde sa teinte');
    }
  }
  assert.match(lignes[0].cells[0].value, /Quantité basse/);
});

test('legende export : une metrique decochee perd texte ET teinte', () => {
  const lignes = getQuestionLegendRows(SEUILS_EXPORT, { ask_questions_qty: false });
  for (const ligne of lignes) {
    assert.equal(ligne.cells[0].value, '', 'colonne quantite vide');
    assert.equal(ligne.cells[0].bg, null, 'colonne quantite sans teinte');
    assert.ok(ligne.cells[1].bg, 'la colonne PU reste teintee');
  }
});

test('legende export : les cas particuliers decoches disparaissent', () => {
  assert.equal(getQuestionLegendSpecialRows('FFFFF3CD', {}).length, 3);
  const restantes = getQuestionLegendSpecialRows('FFFFF3CD', {
    ask_questions_unanswered: false,
    ask_questions_offer_amount_mismatch: false
  });
  assert.equal(restantes.length, 1);
  assert.match(restantes[0].label, /Incohérence d'unité/);
});

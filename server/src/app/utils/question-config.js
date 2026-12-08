/**
 * Seuils d'écart et cases « Poser ces questions » : valeurs par défaut,
 * normalisation et cascade projet → lot.
 *
 * ⚠️ SOURCE UNIQUE. Ces règles décident à la fois QUELLES questions sont
 * générées et QUELLES couleurs sont affichées. Elles étaient recopiées dans
 * `routes/questions/config.js` et absentes de `routes/exports/index.js`, qui
 * lisait `lot_threshold_config` brut : un lot sans override exportait donc des
 * couleurs calculées sur 25/10/10/25 pendant que l'écran utilisait les seuils
 * du projet, et les cases décochées n'éteignaient aucune couleur.
 */

export const DEFAULT_LOT_THRESHOLDS = {
  qty_very_low_threshold: 25,
  qty_low_threshold: 10,
  qty_high_threshold: 10,
  qty_very_high_threshold: 25,
  price_very_low_threshold: 25,
  price_low_threshold: 10,
  price_high_threshold: 10,
  price_very_high_threshold: 25,
  amount_very_low_threshold: 25,
  amount_low_threshold: 10,
  amount_high_threshold: 10,
  amount_very_high_threshold: 25
};

export const LOT_THRESHOLD_FIELDS = Object.keys(DEFAULT_LOT_THRESHOLDS);

// Cases "poser ces questions" par catégorie (migration 044).
export const DEFAULT_ASK_QUESTIONS = {
  ask_questions_qty: true,
  ask_questions_price: true,
  ask_questions_amount: true,
  ask_questions_unanswered: true,
  ask_questions_unit_mismatch: true,
  ask_questions_offer_amount_mismatch: true
};

export const ASK_QUESTION_FIELDS = Object.keys(DEFAULT_ASK_QUESTIONS);

export function normalizeThreshold(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(0, number);
}

export function normalizeAskFlag(value, fallback) {
  if (value === true || value === false) return value;
  if (value === 'true' || value === 1 || value === '1') return true;
  if (value === 'false' || value === 0 || value === '0') return false;
  return Boolean(fallback);
}

/** Seuils effectifs d'un lot : override du lot s'il existe, sinon projet. */
export function effectiveThresholds(projectConfig = {}, lotConfig = {}) {
  const out = {};
  LOT_THRESHOLD_FIELDS.forEach(field => {
    out[field] = lotConfig?.[`${field}_override`]
      ? normalizeThreshold(lotConfig[field], projectConfig?.[field] ?? DEFAULT_LOT_THRESHOLDS[field])
      : normalizeThreshold(projectConfig?.[field], DEFAULT_LOT_THRESHOLDS[field]);
    out[`${field}_override`] = Boolean(lotConfig?.[`${field}_override`]);
  });
  return out;
}

/** Cases « Poser ces questions » effectives d'un lot. */
export function effectiveAskQuestions(projectConfig = {}, lotConfig = {}) {
  const out = {};
  ASK_QUESTION_FIELDS.forEach(field => {
    out[field] = lotConfig?.[`${field}_override`]
      ? normalizeAskFlag(lotConfig[field], projectConfig?.[field] ?? DEFAULT_ASK_QUESTIONS[field])
      : normalizeAskFlag(projectConfig?.[field], DEFAULT_ASK_QUESTIONS[field]);
    out[`${field}_override`] = Boolean(lotConfig?.[`${field}_override`]);
  });
  return out;
}

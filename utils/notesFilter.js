// utils/notesFilter.js
// Server-side guard against clinical content slipping into appointment notes.
//
// The brief explicitly forbids storing real medical records. Notes are for
// logistics (IDs, arrival times, accessibility needs), not clinical details.
// We block a curated list of unambiguous clinical terms. This is not
// exhaustive — the UI also shows a disclaimer — but it catches the obvious
// cases where an admin forgets the rule.

const CLINICAL_TERMS = [
  'diagnosis', 'diagnosed', 'prescription', 'prescribed', 'dosage',
  'milligrams', 'mgs', 'tablet', 'capsule', 'syrup', 'injection',
  'blood test', 'lab result', 'laboratory result', 'x-ray', 'xray',
  'mri', 'ct scan', 'ultrasound', 'biopsy', 'pathology',
  'blood pressure', 'heart rate', 'cholesterol', 'hiv', 'hepatitis',
  'pregnant', 'pregnancy', 'allergy to', 'allergic to',
];

function containsClinicalTerm(text) {
  if (!text) return null;
  const lower = String(text).toLowerCase();
  for (const term of CLINICAL_TERMS) {
    // Word-boundary-ish match so "mgs" doesn't match "images".
    const re = new RegExp(`(^|[^a-z])${term}([^a-z]|$)`, 'i');
    if (re.test(lower)) return term;
  }
  return null;
}

module.exports = { containsClinicalTerm, CLINICAL_TERMS };

/**
 * Clinical rules engine integration point.
 * Do not add guessed or hand-written prescribing advice here.
 * Populate rules from a maintained drug knowledge base and have them reviewed
 * by qualified clinicians before enabling alerts in patient care.
 */
export async function checkMedicationSafety({ newMedication, existingMedications }) {
  const alerts = [];
  const newIngredients = (newMedication.activeIngredients || []).map(x => x.trim().toLowerCase()).filter(Boolean);

  // Deterministic duplicate-ingredient detection only when ingredient identifiers
  // have been verified by your drug catalogue. No brand-name guessing.
  for (const existing of existingMedications) {
    const existingIngredients = (existing.activeIngredients || []).map(x => x.trim().toLowerCase());
    const duplicates = newIngredients.filter(ingredient => existingIngredients.includes(ingredient));
    if (duplicates.length) {
      alerts.push({
        type: 'duplicate_ingredient',
        severity: 'review',
        existingMedication: existing.medicationName,
        matchedIngredients: duplicates,
        message: 'Potential duplicate active ingredient. Verify the ingredient, strength, formulation and current use before proceeding.',
        clinicalStatus: 'requires_clinician_review'
      });
    }
  }

  // Drug-drug interaction alerts should be supplied by an approved interaction
  // knowledge base. This starter intentionally does not infer combinations.
  return {
    alerts,
    checkedAgainst: existingMedications.length,
    disclaimer: 'No alert does not mean the combination is safe. Interaction screening is not configured until an approved clinical knowledge base is connected.'
  };
}

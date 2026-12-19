import type { DrugDosage, DrugInput, PublicDrug } from "../../types/api";

export const EMPTY_DOSAGE: DrugDosage = {
  ageGroup: "",
  dosageForm: "",
  strength: "",
  routeAndDirections: "",
};

export function createEmptyDrugForm(): DrugInput {
  return {
    nameEn: "",
    nameAr: "",
    activeIngredient: "",
    indications: [],
    dosages: [{ ...EMPTY_DOSAGE }],
    sideEffects: [],
    interactions: [],
    warnings: [],
    sourceName: "",
    sourceUrl: "",
  };
}

export function drugToForm(drug: PublicDrug): DrugInput {
  return {
    nameEn: drug.nameEn,
    nameAr: drug.nameAr,
    activeIngredient: drug.activeIngredient,
    indications: [...drug.indications],
    dosages: drug.dosages.length ? drug.dosages.map((d) => ({ ...d })) : [{ ...EMPTY_DOSAGE }],
    sideEffects: [...drug.sideEffects],
    interactions: [...drug.interactions],
    warnings: [...drug.warnings],
    sourceName: drug.sourceName || "",
    sourceUrl: drug.sourceUrl,
  };
}

export function buildDrugPayload(form: DrugInput): {
  payload: DrugInput;
  incompleteDosage: boolean;
} {
  const cleanDosages = form.dosages.filter(
    (d) =>
      d.ageGroup.trim() ||
      d.dosageForm.trim() ||
      d.strength.trim() ||
      d.routeAndDirections.trim(),
  );

  const incompleteDosage = cleanDosages.some(
    (d) =>
      !d.ageGroup.trim() ||
      !d.dosageForm.trim() ||
      !d.strength.trim() ||
      !d.routeAndDirections.trim(),
  );

  return {
    incompleteDosage,
    payload: {
      nameEn: form.nameEn.trim(),
      nameAr: form.nameAr.trim(),
      activeIngredient: form.activeIngredient.trim(),
      indications: form.indications,
      dosages: cleanDosages.map((d) => ({
        ageGroup: d.ageGroup.trim(),
        dosageForm: d.dosageForm.trim(),
        strength: d.strength.trim(),
        routeAndDirections: d.routeAndDirections.trim(),
      })),
      sideEffects: form.sideEffects,
      interactions: form.interactions,
      warnings: form.warnings,
      sourceName: form.sourceName?.trim() || null,
      sourceUrl: form.sourceUrl.trim(),
    },
  };
}

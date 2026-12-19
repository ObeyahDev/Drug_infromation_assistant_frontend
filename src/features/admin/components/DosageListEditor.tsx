import { Plus, Trash2 } from "lucide-react";
import type { DrugDosage, Language } from "../../../types/api";
import { EMPTY_DOSAGE } from "../utils";

interface DosageListEditorProps {
  dosages: DrugDosage[];
  onChange: (next: DrugDosage[]) => void;
  lang: Language;
}

export function DosageListEditor({ dosages, onChange, lang }: DosageListEditorProps) {
  const ar = lang === "ar";

  const updateRow = (idx: number, patch: Partial<DrugDosage>) => {
    const next = [...dosages];
    next[idx] = { ...dosages[idx]!, ...patch };
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          {ar
            ? "الجرعات (الفئة العمرية، الشكل، التركيز، طريقة الاستخدام)"
            : "Dosages (Age Group, Form, Strength, Route & Directions)"}
        </label>
        <button
          type="button"
          onClick={() => onChange([...dosages, { ...EMPTY_DOSAGE }])}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 dark:bg-teal-950/60 dark:text-teal-300 cursor-pointer"
        >
          <Plus className="h-3 w-3" />
          {ar ? "إضافة جرعة" : "Add dosage"}
        </button>
      </div>

      {dosages.map((dose, idx) => (
        <div
          key={idx}
          className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/60"
        >
          <div className="grid gap-2 sm:grid-cols-3">
            <input
              placeholder={ar ? "الفئة العمرية (البالغين)" : "Age group (Adults)"}
              value={dose.ageGroup}
              onChange={(e) => updateRow(idx, { ageGroup: e.target.value })}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <input
              placeholder={ar ? "الشكل الدوائي (أقراص)" : "Form (Tablet)"}
              value={dose.dosageForm}
              onChange={(e) => updateRow(idx, { dosageForm: e.target.value })}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <input
              placeholder={ar ? "التركيز (500 mg)" : "Strength (500 mg)"}
              value={dose.strength}
              onChange={(e) => updateRow(idx, { strength: e.target.value })}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="flex gap-2">
            <input
              placeholder={
                ar
                  ? "طريقة الاستخدام (فموياً كل 6 ساعات)"
                  : "Route & directions (Oral every 6 hours)"
              }
              value={dose.routeAndDirections}
              onChange={(e) => updateRow(idx, { routeAndDirections: e.target.value })}
              className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            {dosages.length > 1 && (
              <button
                type="button"
                onClick={() => onChange(dosages.filter((_, i) => i !== idx))}
                className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

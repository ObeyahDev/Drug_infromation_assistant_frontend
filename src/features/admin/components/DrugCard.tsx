import { useState } from "react";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import type { Language, PublicDrug } from "../../../types/api";

interface DrugCardProps {
  drug: PublicDrug;
  lang: Language;
  onEdit: (drug: PublicDrug) => void;
  onDelete: (id: string) => Promise<boolean>;
}

export function DrugCard({ drug, lang, onEdit, onDelete }: DrugCardProps) {
  const ar = lang === "ar";
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white" dir="auto">
              {ar ? drug.nameAr : drug.nameEn}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400" dir="auto">
              {ar ? drug.nameEn : drug.nameAr}
            </p>
          </div>
          <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
            {drug.activeIngredient}
          </span>
        </div>

        {drug.indications.length > 0 && (
          <div className="mt-3 text-xs text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              {ar ? "الاستخدامات: " : "Indications: "}
            </span>
            {drug.indications.slice(0, 3).join(ar ? "، " : ", ")}
          </div>
        )}

        {drug.dosages.length > 0 && (
          <div className="mt-2 space-y-1">
            {drug.dosages.slice(0, 2).map((d, i) => (
              <div
                key={i}
                className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 dark:bg-slate-800/80 dark:text-slate-300"
              >
                <strong className="text-slate-800 dark:text-slate-100">{d.ageGroup}</strong> ·{" "}
                {d.dosageForm} · {d.strength}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <a
          href={drug.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline dark:text-teal-400"
        >
          {drug.sourceName || (ar ? "المصدر الموثوق" : "Trusted source")}
          <ExternalLink className="h-3 w-3" />
        </a>

        {confirming ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={async () => {
                const ok = await onDelete(drug.id);
                if (!ok) setConfirming(false);
              }}
              className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 cursor-pointer"
            >
              {ar ? "تأكيد الحذف" : "Confirm"}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {ar ? "إلغاء" : "Cancel"}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onEdit(drug)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Pencil className="h-3 w-3" />
              {ar ? "تعديل" : "Edit"}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              {ar ? "حذف" : "Delete"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

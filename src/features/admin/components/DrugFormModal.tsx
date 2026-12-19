import { useState, type FormEvent } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { isSafeHttpUrl } from "../../../lib/api";
import type { DrugInput, Language } from "../../../types/api";
import { buildDrugPayload } from "../utils";
import { DosageListEditor } from "./DosageListEditor";
import { MultiValueField } from "./MultiValueField";

interface DrugFormModalProps {
  lang: Language;
  editingId: string | null;
  initialForm: DrugInput;
  onClose: () => void;
  onSubmit: (editingId: string | null, payload: DrugInput) => Promise<void>;
  formatError: (err: unknown) => string;
}

export function DrugFormModal({
  lang,
  editingId,
  initialForm,
  onClose,
  onSubmit,
  formatError,
}: DrugFormModalProps) {
  const ar = lang === "ar";
  const [form, setForm] = useState<DrugInput>(initialForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isSafeHttpUrl(form.sourceUrl.trim())) {
      setFormError(
        ar
          ? "رابط المصدر يجب أن يبدأ بـ http:// أو https://"
          : "Source URL must start with http:// or https://",
      );
      return;
    }

    const { payload, incompleteDosage } = buildDrugPayload(form);
    if (incompleteDosage) {
      setFormError(
        ar
          ? "يرجى إكمال جميع حقول صف الجرعة أو حذف الصف غير المكتمل."
          : "Please complete all fields in each dosage row or remove incomplete rows.",
      );
      return;
    }

    setSaving(true);
    try {
      await onSubmit(editingId, payload);
      onClose();
    } catch (err) {
      setFormError(formatError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]">
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {editingId
              ? ar
                ? "تعديل بيانات الدواء"
                : "Edit Drug Record"
              : ar
                ? "إضافة دواء جديد"
                : "Add New Drug"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {formError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {ar ? "الاسم بالإنجليزية *" : "Name (English) *"}
              </label>
              <input
                required
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                placeholder="Paracetamol"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {ar ? "الاسم بالعربية *" : "Name (Arabic) *"}
              </label>
              <input
                required
                value={form.nameAr}
                onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                placeholder="باراسيتامول"
                dir="rtl"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {ar ? "المادة الفعالة *" : "Active Ingredient *"}
            </label>
            <input
              required
              value={form.activeIngredient}
              onChange={(e) => setForm({ ...form, activeIngredient: e.target.value })}
              placeholder="Acetaminophen"
              dir="auto"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <MultiValueField
            label={ar ? "دواعي الاستخدام (Indications)" : "Indications"}
            values={form.indications}
            onChange={(indications) => setForm({ ...form, indications })}
            placeholder={ar ? "مثال: خافض حرارة — اضغط Enter" : "e.g. Fever reduction — press Enter"}
            addLabel={ar ? "إضافة" : "Add"}
          />

          <DosageListEditor
            dosages={form.dosages}
            onChange={(dosages) => setForm({ ...form, dosages })}
            lang={lang}
          />

          <MultiValueField
            label={ar ? "الآثار الجانبية (Side Effects)" : "Side Effects"}
            values={form.sideEffects}
            onChange={(sideEffects) => setForm({ ...form, sideEffects })}
            placeholder={ar ? "أضف أثراً جانبياً واضغط Enter" : "Add side effect — press Enter"}
            addLabel={ar ? "إضافة" : "Add"}
          />

          <MultiValueField
            label={ar ? "التداخلات الدوائية (Interactions)" : "Drug Interactions"}
            values={form.interactions}
            onChange={(interactions) => setForm({ ...form, interactions })}
            placeholder={ar ? "أضف تداخلاً دوائياً واضغط Enter" : "Add interaction — press Enter"}
            addLabel={ar ? "إضافة" : "Add"}
          />

          <MultiValueField
            label={ar ? "التحذيرات (Warnings)" : "Warnings"}
            values={form.warnings}
            onChange={(warnings) => setForm({ ...form, warnings })}
            placeholder={ar ? "أضف تحذيراً واضغط Enter" : "Add warning — press Enter"}
            addLabel={ar ? "إضافة" : "Add"}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {ar ? "اسم المصدر (اختياري)" : "Source Name (optional)"}
              </label>
              <input
                value={form.sourceName || ""}
                onChange={(e) => setForm({ ...form, sourceName: e.target.value })}
                placeholder="DailyMed / FDA"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {ar ? "رابط المصدر الموثوق *" : "Trusted Source URL *"}
              </label>
              <input
                required
                type="url"
                value={form.sourceUrl}
                onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
                placeholder="https://dailymed.nlm.nih.gov/..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              {ar ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500 cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {ar ? "حفظ الدواء" : "Save Drug"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useState } from "react";
import { AlertCircle, CheckCircle2, Database, Loader2, Plus, Search } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";
import { AdminHeader } from "../features/admin/components/AdminHeader";
import { DrugCard } from "../features/admin/components/DrugCard";
import { DrugFormModal } from "../features/admin/components/DrugFormModal";
import { MissingRequestsPanel } from "../features/admin/components/MissingRequestsPanel";
import { useAdminDrugs } from "../features/admin/hooks/useAdminDrugs";
import { createEmptyDrugForm, drugToForm } from "../features/admin/utils";
import type { DrugInput, PublicDrug } from "../types/api";

export function AdminDrugsPage() {
  const { lang } = useLanguage();
  const ar = lang === "ar";
  const { drugs, loading, search, setSearch, error, success, saveDrug, removeDrug, toMsg } =
    useAdminDrugs(lang);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [initialForm, setInitialForm] = useState<DrugInput>(createEmptyDrugForm);

  const openCreate = () => {
    setEditingId(null);
    setInitialForm(createEmptyDrugForm());
    setModalOpen(true);
  };

  const openCreateFromQuery = (query: string) => {
    setEditingId(null);
    const base = createEmptyDrugForm();
    const hasArabic = /[\u0600-\u06FF]/.test(query);
    setInitialForm({
      ...base,
      nameAr: hasArabic ? query.slice(0, 120) : "",
      nameEn: hasArabic ? "" : query.slice(0, 120),
    });
    setModalOpen(true);
  };

  const openEdit = (drug: PublicDrug) => {
    setEditingId(drug.id);
    setInitialForm(drugToForm(drug));
    setModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <AdminHeader />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {ar ? "إدارة الأدوية (قاعدة البيانات)" : "Admin Drug Catalog"}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Database className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
              {ar
                ? "تُحفظ الأدوية في PostgreSQL وتُمرّر كمصدر إضافي موثوق أو بديل عند نقص أدلة الـ RAG (ولا تُفهرس تلقائياً في فهرس DailyMed)."
                : "Drugs are stored in PostgreSQL and passed as a supplemental/fallback source when RAG evidence is insufficient (not auto-indexed in DailyMed)."}
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {ar ? "إضافة دواء جديد" : "Add New Drug"}
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {success}
          </div>
        )}

        <MissingRequestsPanel lang={lang} onAddFromRequest={openCreateFromQuery} />

        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              ar
                ? "ابحث بالاسم العربي أو الإنجليزي أو المادة الفعالة…"
                : "Search by name or active ingredient…"
            }
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 ps-9 pe-3 text-xs text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-teal-600 dark:text-teal-400" />
          </div>
        ) : drugs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              {ar ? "لا توجد أدوية مسجلة بعد." : "No drugs found in the catalog yet."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {drugs.map((drug) => (
              <DrugCard
                key={drug.id}
                drug={drug}
                lang={lang}
                onEdit={openEdit}
                onDelete={removeDrug}
              />
            ))}
          </div>
        )}
      </main>

      {modalOpen && (
        <DrugFormModal
          lang={lang}
          editingId={editingId}
          initialForm={initialForm}
          onClose={() => setModalOpen(false)}
          onSubmit={saveDrug}
          formatError={toMsg}
        />
      )}
    </div>
  );
}

import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCircle2, Plus } from "lucide-react";
import { api } from "../../../lib/api";
import type { Language, MissingDrugRequest } from "../../../types/api";

interface MissingRequestsPanelProps {
  lang: Language;
  onAddFromRequest: (query: string) => void;
}

export function MissingRequestsPanel({
  lang,
  onAddFromRequest,
}: MissingRequestsPanelProps) {
  const ar = lang === "ar";
  const [requests, setRequests] = useState<MissingDrugRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.adminDrugs.listRequests();
      setRequests(res.data.items);
    } catch {
      // keep silent if table isn't migrated yet
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleResolve = async (id: string) => {
    try {
      await api.adminDrugs.resolveRequest(id);
      setRequests((prev) => prev.filter((r) => r.id !== id));
    } catch {
      // ignore
    }
  };

  if (loading || requests.length === 0) return null;

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/25">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-amber-900 dark:text-amber-200">
          <Bell className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <span>
            {ar
              ? `طلبات أدوية ناقصة تحتاج إضافة (${requests.length})`
              : `Missing Drug Requests (${requests.length})`}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        {requests.map((req) => (
          <div
            key={req.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-white px-3.5 py-2.5 text-xs dark:border-amber-900/50 dark:bg-slate-900"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-slate-800 dark:text-slate-100" dir="auto">
                {req.query}
              </p>
              <span className="text-[10px] text-slate-400">
                {new Date(req.createdAt).toLocaleString(lang)}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onAddFromRequest(req.query)}
                className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                {ar ? "إضافة دواء" : "Add Drug"}
              </button>
              <button
                type="button"
                onClick={() => handleResolve(req.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <CheckCircle2 className="h-3 w-3" />
                {ar ? "تم الحل" : "Resolve"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

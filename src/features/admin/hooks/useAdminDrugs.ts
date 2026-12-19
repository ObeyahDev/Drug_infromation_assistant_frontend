import { useCallback, useEffect, useState } from "react";
import { ApiError, api } from "../../../lib/api";
import { translateError } from "../../../lib/i18n";
import type { DrugInput, Language, PublicDrug } from "../../../types/api";

export function useAdminDrugs(lang: Language) {
  const [drugs, setDrugs] = useState<PublicDrug[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const toMsg = useCallback(
    (err: unknown) =>
      err instanceof ApiError
        ? translateError(err.code, lang, err.message)
        : translateError("INTERNAL_ERROR", lang),
    [lang],
  );

  const loadDrugs = useCallback(
    async (query?: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.adminDrugs.list(query);
        setDrugs(res.data.items);
      } catch (err) {
        setError(toMsg(err));
      } finally {
        setLoading(false);
      }
    },
    [toMsg],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadDrugs(search);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search, loadDrugs]);

  const saveDrug = useCallback(
    async (editingId: string | null, payload: DrugInput) => {
      setError(null);
      setSuccess(null);
      if (editingId) {
        await api.adminDrugs.update(editingId, payload);
        setSuccess(
          lang === "ar" ? "تم تحديث بيانات الدواء بنجاح." : "Drug record updated successfully.",
        );
      } else {
        await api.adminDrugs.create(payload);
        setSuccess(
          lang === "ar" ? "تمت إضافة الدواء لقاعدة البيانات بنجاح." : "Drug added to database.",
        );
      }
      await loadDrugs(search);
    },
    [lang, loadDrugs, search],
  );

  const removeDrug = useCallback(
    async (id: string) => {
      setError(null);
      setSuccess(null);
      try {
        await api.adminDrugs.remove(id);
        setDrugs((prev) => prev.filter((d) => d.id !== id));
        setSuccess(lang === "ar" ? "تم حذف السجل الدوائي." : "Drug record deleted.");
        return true;
      } catch (err) {
        setError(toMsg(err));
        return false;
      }
    },
    [lang, toMsg],
  );

  return {
    drugs,
    loading,
    search,
    setSearch,
    error,
    setError,
    success,
    setSuccess,
    saveDrug,
    removeDrug,
    toMsg,
  };
}

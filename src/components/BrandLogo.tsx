import { Pill } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  const { t } = useLanguage();
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white shadow-sm shadow-teal-700/20">
        <Pill className="h-5 w-5 -rotate-45" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.brand}
          </div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {t.brandSub}
          </div>
        </div>
      )}
    </div>
  );
}

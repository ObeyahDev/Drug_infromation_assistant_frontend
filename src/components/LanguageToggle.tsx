import { Languages } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";

export function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang, toggleLang } = useLanguage();
  const label = lang === "en" ? "التبديل إلى العربية" : "Switch to English";
  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label={label}
      title={label}
      className={`inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-500/60 dark:hover:bg-slate-700 cursor-pointer ${className}`}
    >
      <Languages className="h-3.5 w-3.5" />
      <span>{lang === "en" ? "العربية" : "English"}</span>
    </button>
  );
}

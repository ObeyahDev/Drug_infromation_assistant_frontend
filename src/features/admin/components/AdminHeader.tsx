import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { BrandLogo } from "../../../components/BrandLogo";
import { LanguageToggle } from "../../../components/LanguageToggle";
import { ThemeToggle } from "../../../components/ThemeToggle";
import { useLanguage } from "../../../contexts/LanguageContext";

export function AdminHeader() {
  const { lang, isRtl } = useLanguage();
  const ar = lang === "ar";
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  return (
    <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link to="/" className="hidden sm:block">
            <BrandLogo />
          </Link>
          <Link
            to="/app"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <BackArrow className="h-3.5 w-3.5" />
            {ar ? "العودة للشات" : "Workspace"}
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 sm:inline-flex dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            {ar ? "لوحة الإدارة" : "Admin"}
          </span>
          <ThemeToggle />
          <LanguageToggle />
        </div>
      </div>
    </header>
  );
}

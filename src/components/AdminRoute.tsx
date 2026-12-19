import { Navigate } from "react-router-dom";
import { Loader2, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import type { ReactNode } from "react";

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const { lang } = useLanguage();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="h-7 w-7 animate-spin text-teal-600 dark:text-teal-400" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "admin") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center dark:bg-slate-950">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-8 shadow-sm dark:border-rose-900/60 dark:bg-slate-900">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            {lang === "ar" ? "صلاحية الإدارة مطلوبة" : "Admin Access Required"}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {lang === "ar"
              ? "هذه الصفحة مخصصة لحسابات الإدارة (admin) فقط. يتم التحقق من الصلاحية في الخادم الخلفي."
              : "This page is restricted to administrator accounts. Access is enforced by the backend API."}
          </p>
          <Link
            to="/app"
            className="mt-5 inline-flex rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600"
          >
            {lang === "ar" ? "العودة للمحادثات" : "Back to Workspace"}
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

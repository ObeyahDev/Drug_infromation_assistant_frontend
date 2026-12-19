import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Database,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { LanguageToggle } from "../components/LanguageToggle";
import { ThemeToggle } from "../components/ThemeToggle";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { ApiError, api } from "../lib/api";
import { translateError } from "../lib/i18n";
import type { HealthData, Language } from "../types/api";

export function SettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const { t, lang, setLang, isRtl } = useLanguage();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || "");
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(
    user?.preferredLanguage || lang,
  );
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [health, setHealth] = useState<HealthData | null>(null);
  const [healthError, setHealthError] = useState(false);
  const [checkingHealth, setCheckingHealth] = useState(true);

  const checkHealth = useCallback(async () => {
    setCheckingHealth(true);
    setHealthError(false);
    try {
      const res = await api.health();
      setHealth(res.data);
    } catch {
      setHealth(null);
      setHealthError(true);
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPreferredLanguage(user.preferredLanguage);
    }
  }, [user]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);
    try {
      const res = await api.users.updateMe({
        name: name.trim(),
        preferredLanguage,
      });
      updateUser(res.data.user);
      setLang(res.data.user.preferredLanguage);
      setSaveMessage(t.settings.saved);
    } catch (err) {
      if (err instanceof ApiError) {
        setSaveError(translateError(err.code, lang, err.message));
      } else {
        setSaveError(translateError("INTERNAL_ERROR", lang));
      }
    } finally {
      setSaving(false);
    }
  };

  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  const statusLabel = (val: "ok" | "degraded" | "unavailable" | "offline" | undefined) => {
    if (val === "ok") return lang === "ar" ? "متصل" : "ok";
    if (val === "degraded") return lang === "ar" ? "متراجع" : "degraded";
    if (val === "unavailable") return lang === "ar" ? "غير متاح" : "unavailable";
    return lang === "ar" ? "غير متصل" : "offline";
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Link to="/" className="hidden sm:block">
              <BrandLogo />
            </Link>
            <Link
              to="/app"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <BackArrow className="h-3.5 w-3.5" />
              {t.settings.backToChat}
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.settings.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.settings.subtitle}</p>
        </div>

        {/* Profile Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t.settings.profileCard}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold uppercase ${
                  user?.role === "admin"
                    ? "bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {user?.role === "admin"
                  ? lang === "ar"
                    ? "أدمن (admin)"
                    : "admin"
                  : lang === "ar"
                    ? "مستخدم (user)"
                    : "user"}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  user?.emailVerified
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                    : "bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300"
                }`}
              >
                {user?.emailVerified ? t.settings.emailVerified : t.settings.emailUnverified}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {user?.hasPassword ? t.settings.passwordAuth : t.settings.googleOnly}
              </span>
            </div>
          </div>

          <form onSubmit={handleSave} className="mt-5 space-y-4">
            {saveMessage && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {saveMessage}
              </div>
            )}
            {saveError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {saveError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.settings.nameLabel}
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.settings.emailLabel}
                </label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ""}
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.settings.languageLabel}
              </label>
              <div className="grid max-w-xs grid-cols-2 gap-2">
                {(["ar", "en"] as Language[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setPreferredLanguage(code)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                      preferredLanguage === code
                        ? "border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-300"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {code === "ar" ? "العربية (AR)" : "English (EN)"}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {t.settings.saveChanges}
              </button>
              <span className="ms-auto text-xs text-slate-400 dark:text-slate-500">
                {t.settings.memberSince}:{" "}
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString(lang) : "—"}
              </span>
            </div>

            {user?.role === "admin" ? (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs dark:border-teal-800 dark:bg-teal-950/40">
                <span className="font-semibold text-teal-900 dark:text-teal-200">
                  {lang === "ar"
                    ? "لديك صلاحية الإدارة — يمكنك إضافة وتعديل الأدوية."
                    : "You have admin access — manage the supplemental drug catalog."}
                </span>
                <Link
                  to="/admin"
                  className="rounded-lg bg-teal-700 px-3 py-1.5 font-semibold text-white hover:bg-teal-800 dark:bg-teal-600"
                >
                  {lang === "ar" ? "فتح لوحة الأدمن" : "Open Admin Dashboard"}
                </Link>
              </div>
            ) : (
              <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[11px] text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                {lang === "ar" ? (
                  <>
                    لإظهار وفتح <strong>لوحة الأدمن</strong> (<code>/admin</code>)، رقّي حسابك يدوياً من الباك إند بالأمر:
                    <code className="ms-1 rounded bg-white px-1.5 py-0.5 font-mono text-teal-800 dark:bg-slate-900 dark:text-teal-300">
                      npm run admin:promote -- {user?.email}
                    </code>
                  </>
                ) : (
                  <>
                    To access the <strong>Admin Dashboard</strong> (<code>/admin</code>), promote your account from the backend:
                    <code className="ms-1 rounded bg-white px-1.5 py-0.5 font-mono text-teal-800 dark:bg-slate-900 dark:text-teal-300">
                      npm run admin:promote -- {user?.email}
                    </code>
                  </>
                )}
              </div>
            )}
          </form>
        </section>

        {/* Session Security & Live Health */}
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <ShieldCheck className="h-5 w-5 text-teal-700 dark:text-teal-400" />
              <h2>{t.settings.securityCard}</h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{t.settings.securityInMemory}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{t.settings.securityCookie}</span>
              </li>
            </ul>
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate("/", { replace: true });
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t.nav.logout}
            </button>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Activity className="h-5 w-5 text-teal-700 dark:text-teal-400" />
                <h2>{t.settings.systemHealthCard}</h2>
              </div>
              <button
                type="button"
                onClick={checkHealth}
                disabled={checkingHealth}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
              >
                <RefreshCw className={`h-3 w-3 ${checkingHealth ? "animate-spin" : ""}`} />
                {t.settings.refreshHealth}
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/70">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  {t.settings.apiStatus}
                </span>
                <span
                  className={`font-bold ${
                    health?.status === "ok"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : healthError
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {checkingHealth ? "…" : statusLabel(health?.status ?? "offline")}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/70">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                  <Database className="h-3.5 w-3.5" />
                  {t.settings.dbStatus}
                </span>
                <span
                  className={`font-bold ${
                    health?.database === "ok"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {checkingHealth ? "…" : statusLabel(health?.database ?? "unavailable")}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/70">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  {t.settings.uptime}
                </span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                  {health ? `${health.uptimeSeconds}${lang === "ar" ? " ث" : "s"}` : "—"}
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  ExternalLink,
  KeyRound,
  Languages,
  Lock,
  LogOut,
  ShieldCheck,
  Sparkles,
  Terminal,
  UserCheck,
  Zap,
} from "lucide-react";
import { BackendStatusBadge } from "../components/BackendStatusBadge";
import { BrandLogo } from "../components/BrandLogo";
import { LanguageToggle } from "../components/LanguageToggle";
import { ThemeToggle } from "../components/ThemeToggle";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";

const FEATURE_ICONS = [Languages, BookOpen, AlertTriangle, KeyRound, UserCheck, Database];

export function LandingPage() {
  const { t, lang, isRtl } = useLanguage();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const Arrow = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
            <a href="#features" className="transition hover:text-teal-700 dark:hover:text-teal-400">
              {t.nav.features}
            </a>
            <a href="#how-it-works" className="transition hover:text-teal-700 dark:hover:text-teal-400">
              {t.nav.howItWorks}
            </a>
            <a href="#security" className="transition hover:text-teal-700 dark:hover:text-teal-400">
              {t.nav.security}
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <BackendStatusBadge />
            </div>
            <ThemeToggle />
            <LanguageToggle />
            {user ? (
              <>
                <Link
                  to="/app"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  {t.nav.openApp}
                  <Arrow className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    navigate("/", { replace: true });
                  }}
                  title={t.nav.logout}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.nav.logout}</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden h-8 items-center rounded-lg px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:inline-flex dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {t.nav.login}
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  {t.nav.register}
                  <Arrow className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-white via-teal-50/35 to-slate-50 dark:border-slate-800/80 dark:from-slate-900 dark:via-teal-950/20 dark:to-slate-950">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 start-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-teal-200/25 blur-3xl dark:bg-teal-500/10"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-6 animate-fade-in-up">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t.hero.badge}</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.15] dark:text-white">
              {t.hero.titleStart}{" "}
              <span className="bg-gradient-to-r from-teal-700 to-emerald-600 bg-clip-text text-transparent dark:from-teal-400 dark:to-emerald-400">
                {t.hero.titleHighlight}
              </span>{" "}
              {t.hero.titleEnd}
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              {t.hero.subtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={user ? "/app" : "/register"}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-teal-700/20 transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                {t.hero.primaryCta}
                <Arrow className="h-4 w-4" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t.hero.secondaryCta}
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <Terminal className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              <span>{t.hero.mockHint}</span>
            </div>
          </div>

          {/* Interactive Product Preview Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xl shadow-slate-900/5 sm:p-6 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/30">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  POST /api/v1/chats/:id/messages
                </span>
              </div>

              <div className="space-y-4">
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-ee-sm bg-teal-700 px-4 py-3 text-sm leading-relaxed text-white shadow-sm dark:bg-teal-600">
                    {lang === "ar"
                      ? "هل يمكن تناول الإيبوبروفين مع الوارفارين؟"
                      : "Can Ibuprofen be taken safely alongside Warfarin?"}
                  </div>
                </div>

                <div className="flex flex-col items-start gap-2">
                  <div className="max-w-[95%] rounded-2xl rounded-es-sm border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-100">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        {t.workspace.statusCompleted}
                      </span>
                      <span className="text-[11px] font-medium uppercase text-slate-400">
                        {lang}
                      </span>
                    </div>
                    <p>
                      {lang === "ar"
                        ? "يُنصح بتجنب الجمع بين الإيبوبروفين (NSAID) والوارفارين، لأنه يزيد بشكل ملحوظ من خطر النزيف المعوي والمجموعي. يُرجى استشارة الطبيب لاختيار بديل آمن."
                        : "Combining Ibuprofen (an NSAID) with Warfarin is generally avoided because it significantly increases the risk of gastrointestinal and systemic bleeding. Consult a clinician for safer alternatives."}
                    </p>
                  </div>

                  <div className="w-full rounded-xl border border-teal-100 bg-teal-50/50 p-3.5 dark:border-teal-900/70 dark:bg-teal-950/30">
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-teal-900 dark:text-teal-200">
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                        {lang === "ar" ? "لقطة مصدر علمي موثّق" : "Verified Source Snapshot"}
                      </span>
                      <span className="font-mono text-[11px] text-teal-700 dark:text-teal-300">
                        94% {t.workspace.relevance}
                      </span>
                    </div>
                    <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-teal-100 dark:bg-slate-800">
                      <div className="h-full w-[94%] rounded-full bg-teal-600 dark:bg-teal-400" />
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {lang === "ar"
                        ? "«مضادات الالتهاب غير الستيرويدية تثبط تجمع الصفائح الدموية وقد تتداخل مع استقلاب الوارفارين...»"
                        : '"NSAIDs inhibit platelet aggregation and irritate gastric mucosa, compounding anticoagulant bleeding risk…"'}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-mono">
                        {t.workspace.docId}: rx-2026 · {t.workspace.chunkId}: c-14
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-teal-700 dark:text-teal-400">
                        {t.workspace.openSource}
                        <ExternalLink className="h-3 w-3" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Medical Disclaimer Strip */}
      <div className="border-b border-amber-200/80 bg-amber-50/80 dark:border-amber-900/60 dark:bg-amber-950/30">
        <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-3.5 text-xs text-amber-900 sm:items-center sm:px-6 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 sm:mt-0 dark:text-amber-400" />
          <p>
            <strong className="font-semibold">{t.disclaimer.title}:</strong> {t.disclaimer.body}
          </p>
        </div>
      </div>

      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            {t.features.heading}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
            {t.features.subheading}
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {t.features.items.map((item, idx) => {
            const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length];
            return (
              <div
                key={item.title}
                className="group rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700/70"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition group-hover:bg-teal-700 group-hover:text-white dark:bg-teal-950/80 dark:text-teal-400 dark:group-hover:bg-teal-600 dark:group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works Pipeline */}
      <section
        id="how-it-works"
        className="border-y border-slate-200/80 bg-white py-16 sm:py-24 dark:border-slate-800 dark:bg-slate-900/60"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {t.pipeline.heading}
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base dark:text-slate-400">
              {t.pipeline.subheading}
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {t.pipeline.steps.map((s) => (
              <div
                key={s.step}
                className="relative rounded-2xl border border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 font-mono text-xs font-bold text-white dark:bg-teal-600">
                  {s.step}
                </span>
                <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">{s.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section id="security" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white dark:bg-teal-950 dark:text-teal-300 dark:border dark:border-teal-800">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>{lang === "ar" ? "حماية متعددة الطبقات" : "Defense in Depth"}</span>
            </div>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {t.security.heading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t.security.subheading}
            </p>
            <div className="mt-6">
              <Link
                to={user ? "/settings" : "/register"}
                className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 transition hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
              >
                <Lock className="h-4 w-4" />
                {user ? t.nav.settings : t.hero.primaryCta}
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            {t.security.items.map((sec) => (
              <div
                key={sec.label}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{sec.label}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {sec.detail}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mock RAG Test States */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="rounded-3xl bg-slate-900 px-6 py-10 text-white sm:px-10 sm:py-12 dark:border dark:border-slate-800">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
              <Zap className="h-3.5 w-3.5" />
              <span>RAG_MODE=mock</span>
            </div>
            <h2 className="mt-3 text-xl font-bold sm:text-2xl">{t.testStates.heading}</h2>
            <p className="mt-2 text-sm text-slate-300">{t.testStates.subheading}</p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {t.testStates.flags.map((f) => (
              <div
                key={f.flag}
                className="rounded-2xl border border-slate-700/80 bg-slate-800/70 p-5"
              >
                <code className="inline-block rounded-md bg-teal-500/20 px-2.5 py-1 font-mono text-xs font-bold text-teal-300">
                  {f.flag}
                </code>
                <h3 className="mt-3 text-sm font-semibold text-white">{f.label}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:px-6 dark:text-slate-400">
          <BrandLogo compact />
          <p className="text-center">{t.footer.rights}</p>
          <BackendStatusBadge />
        </div>
      </footer>
    </div>
  );
}

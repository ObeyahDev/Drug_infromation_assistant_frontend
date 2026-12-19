import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { useLanguage } from "../contexts/LanguageContext";

type Status = "checking" | "ok" | "degraded" | "offline";

export function BackendStatusBadge() {
  const { t } = useLanguage();
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    let mounted = true;
    api
      .health()
      .then((res) => {
        if (!mounted) return;
        setStatus(res.data.status === "ok" ? "ok" : "degraded");
      })
      .catch(() => {
        if (!mounted) return;
        setStatus("offline");
      });
    return () => {
      mounted = false;
    };
  }, []);

  const config: Record<
    Status,
    { dot: string; bg: string; text: string; label: string }
  > = {
    checking: {
      dot: "bg-slate-400 animate-pulse",
      bg: "bg-slate-100 border-slate-200 dark:bg-slate-800 dark:border-slate-700",
      text: "text-slate-600 dark:text-slate-300",
      label: t.hero.healthChecking,
    },
    ok: {
      dot: "bg-emerald-500",
      bg: "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/50 dark:border-emerald-800",
      text: "text-emerald-800 dark:text-emerald-300",
      label: t.hero.healthOnline,
    },
    degraded: {
      dot: "bg-amber-500",
      bg: "bg-amber-50 border-amber-200 dark:bg-amber-950/50 dark:border-amber-800",
      text: "text-amber-800 dark:text-amber-300",
      label: t.hero.healthDegraded,
    },
    offline: {
      dot: "bg-rose-400",
      bg: "bg-rose-50 border-rose-200 dark:bg-rose-950/50 dark:border-rose-800",
      text: "text-rose-700 dark:text-rose-300",
      label: t.hero.healthOffline,
    },
  };

  const c = config[status];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${c.bg} ${c.text}`}
    >
      <span className={`h-2 w-2 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  );
}

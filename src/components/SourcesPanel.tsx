import { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";
import { isSafeHttpUrl } from "../lib/api";
import type { PublicSource } from "../types/api";

export function SourcesPanel({ sources }: { sources: PublicSource[] }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(true);

  if (!sources.length) return null;

  return (
    <div className="mt-2.5 w-full overflow-hidden rounded-xl border border-teal-100 bg-teal-50/45 dark:border-teal-900/70 dark:bg-teal-950/30">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-semibold text-teal-900 transition hover:bg-teal-50 dark:text-teal-200 dark:hover:bg-teal-950/50 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
          {open ? t.workspace.hideSources : t.workspace.showSources}
          <span className="rounded-full bg-teal-100 px-1.5 py-0.5 font-mono text-[10px] text-teal-800 dark:bg-teal-900 dark:text-teal-200">
            {sources.length}
          </span>
        </span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {open && (
        <div className="divide-y divide-teal-100/80 border-t border-teal-100 dark:divide-teal-900/60 dark:border-teal-900/60">
          {sources.map((src) => {
            const scorePct =
              typeof src.relevanceScore === "number"
                ? Math.max(0, Math.min(100, Math.round(src.relevanceScore * 100)))
                : null;
            const safeUrl = isSafeHttpUrl(src.sourceUrl) ? src.sourceUrl : null;

            return (
              <div key={`${src.documentId}-${src.chunkId}`} className="p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100" dir="auto">
                    {src.title}
                  </div>
                  {scorePct !== null && (
                    <span className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                      {scorePct}% {t.workspace.relevance}
                    </span>
                  )}
                </div>

                {scorePct !== null && (
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-teal-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-teal-600 transition-all dark:bg-teal-400"
                      style={{ width: `${scorePct}%` }}
                    />
                  </div>
                )}

                {src.excerpt && (
                  <p
                    className="mt-2 rounded-lg border border-teal-100/70 bg-white/80 px-3 py-2 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300"
                    dir="auto"
                  >
                    “{src.excerpt}”
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-mono">
                    {t.workspace.docId}: {src.documentId} · {t.workspace.chunkId}: {src.chunkId}
                  </span>
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:text-teal-800 hover:underline dark:text-teal-400 dark:hover:text-teal-300"
                    >
                      {t.workspace.openSource}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

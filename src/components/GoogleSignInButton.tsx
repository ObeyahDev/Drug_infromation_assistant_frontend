import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../contexts/LanguageContext";
import { useTheme } from "../contexts/ThemeContext";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (opts: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

export function GoogleSignInButton({
  onCredential,
  onError,
}: {
  onCredential: (idToken: string) => void;
  onError: (msg: string) => void;
}) {
  const { t, lang } = useLanguage();
  const { isDark } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
  }, [onCredential, onError]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !containerRef.current) return;

    let cancelled = false;
    let pollTimer: number | undefined;

    const initButton = () => {
      if (cancelled || !window.google?.accounts?.id || !containerRef.current) return;
      const measuredWidth = containerRef.current.parentElement?.clientWidth || containerRef.current.clientWidth || 320;
      const buttonWidth = Math.min(400, Math.max(200, Math.round(measuredWidth)));

      try {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (res) => {
            if (res.credential) {
              onCredentialRef.current(res.credential);
            } else {
              onErrorRef.current(
                lang === "ar"
                  ? "لم يتم استلام رمز تسجيل الدخول من Google."
                  : "No credential returned by Google.",
              );
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        containerRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: isDark ? "filled_black" : "outline",
          size: "large",
          shape: "rectangular",
          type: "standard",
          width: buttonWidth,
          locale: lang,
          text: "continue_with",
        });
        setReady(true);
      } catch {
        onErrorRef.current(
          lang === "ar"
            ? "تعذّر تهيئة زر تسجيل الدخول بـ Google."
            : "Failed to initialize Google Sign-In button.",
        );
      }
    };

    if (window.google?.accounts?.id) {
      initButton();
      return () => {
        cancelled = true;
      };
    }

    const scriptId = "google-gsi-client";
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    const onLoad = () => initButton();
    script.addEventListener("load", onLoad);

    // Fallback in case the script finished loading before listener attached
    pollTimer = window.setInterval(() => {
      if (window.google?.accounts?.id) {
        if (pollTimer) window.clearInterval(pollTimer);
        initButton();
      }
    }, 250);

    return () => {
      cancelled = true;
      script?.removeEventListener("load", onLoad);
      if (pollTimer) window.clearInterval(pollTimer);
    };
  }, [lang, isDark]);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-center">
        <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-500">
          <span>{t.auth.googleBtn}</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-400">{t.auth.googleHint}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[44px] w-full items-center justify-center">
      <div
        ref={containerRef}
        className={`flex w-full justify-center transition-opacity ${ready ? "opacity-100" : "opacity-50"}`}
      />
    </div>
  );
}

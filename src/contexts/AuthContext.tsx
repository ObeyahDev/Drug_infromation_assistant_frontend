import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  api,
  registerSessionExpiredHandler,
  setAccessToken,
} from "../lib/api";
import type { Language, PublicUser } from "../types/api";
import { LANG_STORAGE_KEY, useLanguage } from "./LanguageContext";

interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    preferredLanguage?: Language;
  }) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: PublicUser) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const { setLang } = useLanguage();

  const applySession = useCallback(
    (nextUser: PublicUser, accessToken: string, syncLanguage = false) => {
      setAccessToken(accessToken);
      setUser(nextUser);
      if (syncLanguage) {
        setLang(nextUser.preferredLanguage);
        return;
      }
      try {
        const saved = localStorage.getItem(LANG_STORAGE_KEY);
        if (saved !== "ar" && saved !== "en") {
          setLang(nextUser.preferredLanguage);
        }
      } catch {
        setLang(nextUser.preferredLanguage);
      }
    },
    [setLang],
  );

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      setAccessToken(null);
      setUser(null);
    });

    let active = true;
    (async () => {
      const session = await api.auth.refresh();
      if (!active) return;
      if (session) {
        applySession(session.user, session.accessToken);
      } else {
        setUser(null);
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [applySession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api.auth.login({ email, password });
      applySession(res.data.user, res.data.accessToken, true);
    },
    [applySession],
  );

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      preferredLanguage?: Language;
    }) => {
      const res = await api.auth.register(payload);
      applySession(res.data.user, res.data.accessToken, true);
    },
    [applySession],
  );

  const loginWithGoogle = useCallback(
    async (idToken: string) => {
      const res = await api.auth.google(idToken);
      applySession(res.data.user, res.data.accessToken, false);
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const updateUser = useCallback((next: PublicUser) => {
    setUser(next);
  }, []);

  const refreshUser = useCallback(async () => {
    const res = await api.auth.me();
    setUser(res.data.user);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

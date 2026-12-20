import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { LanguageToggle } from "../components/LanguageToggle";
import { SourcesPanel } from "../components/SourcesPanel";
import { ThemeToggle } from "../components/ThemeToggle";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { ApiError, api } from "../lib/api";
import { translateError } from "../lib/i18n";
import type { Language, PublicChat, PublicMessage, RateLimitInfo } from "../types/api";

const MAX_CHARS = 2000;

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function cleanOcrText(raw: string): string {
  // Remove ONLY asterisk characters while keeping all text inside intact.
  return raw
    .replace(/\*/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function humanizeAssistantText(raw: string): string {
  const paragraphs: string[] = [];
  const buffer: string[] = [];

  const flush = () => {
    if (!buffer.length) return;
    const joined = buffer.join(" ").replace(/[ \t]{2,}/g, " ").trim();
    if (joined) paragraphs.push(joined);
    buffer.length = 0;
  };

  for (const rawLine of raw.split("\n")) {
    let line = rawLine.replace(/\s*\[S\d+\]/gi, "").replace(/\*/g, "").trim();
    if (!line) {
      flush();
      continue;
    }
    if (line.startsWith("⚠️")) {
      flush();
      paragraphs.push(line);
      continue;
    }
    const wasBullet = /^(?:[•*▪▸►\-–—]+|\d+[.)])\s+/.test(line);
    line = line
      .replace(/^(?:[•*▪▸►\-–—]+|\d+[.)])\s+/, "")
      .replace(/^\([أ-يa-zA-Z]\)\s*/, "")
      .replace(/[ \t]{2,}/g, " ")
      .trim();
    if (!line) continue;

    if (wasBullet) {
      buffer.push(/[:：.!?؟،]$/.test(line) ? line : `${line}.`);
    } else if (/[:：]$/.test(line)) {
      flush();
      buffer.push(line);
    } else {
      buffer.push(line);
    }
  }

  flush();
  return paragraphs.join("\n\n").trim();
}

function toSpokenText(raw: string): string {
  return humanizeAssistantText(raw)
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[⚠️•▪▸►#`]/g, " ")
    .replace(/\(([أ-يa-zA-Z])\)/g, " ")
    .replace(/\n+/g, ". ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\.\s*\./g, ".")
    .trim();
}

function pickVoice(lang: Language): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis?.getVoices?.() ?? [];
  if (!voices.length) return null;
  if (lang === "ar") {
    return (
      voices.find((v) => v.name.toLowerCase().includes("majed")) ??
      voices.find((v) => v.name.toLowerCase().includes("maged")) ??
      voices.find((v) => v.name.toLowerCase().includes("tarik")) ??
      voices.find((v) => v.lang.toLowerCase().startsWith("ar-001")) ??
      voices.find((v) => v.lang.toLowerCase().startsWith("ar-eg")) ??
      voices.find((v) => v.lang.toLowerCase().startsWith("ar-sa")) ??
      voices.find((v) => v.lang.toLowerCase().startsWith("ar")) ??
      null
    );
  }
  // Prefer calm male English voices instead of fast defaults.
  return (
    voices.find((v) => v.name.toLowerCase().includes("daniel")) ??
    voices.find((v) => v.name.toLowerCase().includes("aaron")) ??
    voices.find((v) => v.name.toLowerCase().includes("fred")) ??
    voices.find((v) => v.lang.toLowerCase().startsWith("en-us")) ??
    voices.find((v) => v.lang.toLowerCase().startsWith("en")) ??
    null
  );
}

function deriveTitleFromQuestion(content: string): string {
  const MAX = 50;
  const normalized = content.replace(/\r\n/g, "\n").trim();

  const nameMatch = normalized.match(/(?:اسم الدواء|Drug Name)\s*:\s*([^\n]+)/i);
  const ingMatch = normalized.match(/(?:المادة الفعالة|Active Ingredient)\s*:\s*([^\n]+)/i);
  const strMatch = normalized.match(/(?:التركيز|Strength)\s*:\s*([^\n]+)/i);
  if (nameMatch?.[1] || ingMatch?.[1]) {
    const invalid = /^(غير واضح|not visible|n\/a|-)$/i;
    const rawName = nameMatch?.[1]?.trim() ?? "";
    const rawIng = ingMatch?.[1]?.trim() ?? "";
    const rawStr = strMatch?.[1]?.trim() ?? "";
    const primary = !invalid.test(rawName) ? rawName : !invalid.test(rawIng) ? rawIng : "";
    const cleanStr = rawStr && !invalid.test(rawStr) ? rawStr : "";
    const ocrTitle = [primary, cleanStr].filter(Boolean).join(" ").trim();
    if (ocrTitle) {
      const chars = Array.from(ocrTitle);
      return chars.length <= MAX ? ocrTitle : `${chars.slice(0, MAX).join("").trimEnd()}…`;
    }
  }

  // Remove common conversational filler prefixes for a cleaner instant optimistic title.
  const singleLine = normalized
    .replace(/\*/g, "")
    .replace(/\s+/g, " ")
    .replace(
      /^(?:لو سمحت|من فضلك|ممكن تقولي|ممكن اعرف|عايز اعرف|عاوز اعرف|قولي|اشرحلي|كلمني عن|what (?:is|are)(?: the)?|can you (?:tell me|explain)(?: about)?|please explain|tell me about)\s+/i,
      "",
    )
    .trim();
  const chars = Array.from(singleLine);
  if (chars.length <= MAX) return singleLine;

  const sliced = chars.slice(0, MAX).join("");
  const lastSpace = sliced.lastIndexOf(" ");
  const cleanCut = lastSpace > Math.floor(MAX * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${cleanCut.trimEnd()}…`;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function ChatWorkspace() {
  const { chatId: routeChatId } = useParams<{ chatId?: string }>();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { t, lang } = useLanguage();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Chats state
  const [chats, setChats] = useState<PublicChat[]>([]);
  const [chatsCursor, setChatsCursor] = useState<string | null>(null);
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMoreChats, setLoadingMoreChats] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Rename & delete state
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [deletingChatId, setDeletingChatId] = useState<string | null>(null);

  // Active chat messages state
  const [messages, setMessages] = useState<PublicMessage[]>([]);
  const [messagesCursor, setMessagesCursor] = useState<string | null>(null);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);

  // Composer state
  const [draft, setDraft] = useState("");
  const [messageLang, setMessageLang] = useState<Language>(user?.preferredLanguage ?? lang);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<{ message: string; retryContent: string } | null>(null);
  const [rateLimit, setRateLimit] = useState<RateLimitInfo | null>(null);

  // Voice STT / TTS & OCR state (strictly text-only sent to chat/RAG)
  const [recording, setRecording] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [loadingTtsId, setLoadingTtsId] = useState<string | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [toolNotice, setToolNotice] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    window.speechSynthesis?.cancel();
    setSpeakingId(null);
    setLoadingTtsId(null);
  }, []);

  // Auto-expand message box upwards as text grows (56px min -> 240px max)
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const nextHeight = Math.min(240, Math.max(56, el.scrollHeight));
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > 240 ? "auto" : "hidden";
  }, [draft]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      stopSpeaking();
    };
  }, [stopSpeaking]);

  const toggleVoiceInput = () => {
    setToolNotice(null);
    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }
    const Ctor = getSpeechRecognition();
    if (!Ctor) {
      setToolNotice(
        lang === "ar"
          ? "المتصفح لا يدعم تحويل الصوت إلى نص. جرّب Chrome أو Edge."
          : "Speech recognition is not supported in this browser. Try Chrome or Edge.",
      );
      return;
    }
    const rec = new Ctor();
    rec.lang = messageLang === "ar" ? "ar-EG" : "en-US";
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        parts.push(event.results[i]?.[0]?.transcript ?? "");
      }
      const transcript = parts.join(" ").trim();
      if (transcript) {
        setDraft((prev) => `${prev ? `${prev} ` : ""}${transcript}`.slice(0, MAX_CHARS));
      }
    };
    rec.onerror = () => {
      setRecording(false);
      setToolNotice(
        lang === "ar"
          ? "تعذّر التقاط الصوت. تأكد من صلاحية الميكروفون."
          : "Could not capture speech. Please check microphone permissions.",
      );
    };
    rec.onend = () => setRecording(false);
    recognitionRef.current = rec;
    setRecording(true);
    rec.start();
  };

  const toggleSpeakMessage = async (msg: PublicMessage) => {
    setToolNotice(null);
    if (speakingId === msg.id || loadingTtsId === msg.id) {
      stopSpeaking();
      return;
    }

    const cleanText = toSpokenText(msg.content);
    if (!cleanText) return;

    const hasArabicChars = /[\u0600-\u06FF]/.test(cleanText);
    const targetLang: Language = hasArabicChars ? "ar" : msg.language;

    stopSpeaking();
    setLoadingTtsId(msg.id);

    // Primary: backend native male voice audio (Majed for AR, Daniel/Aaron for EN at calm pace).
    try {
      const blob = await api.tts.speak(cleanText, targetLang);
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audioUrlRef.current = url;
      audio.onended = () => stopSpeaking();
      audio.onerror = () => stopSpeaking();
      setLoadingTtsId(null);
      setSpeakingId(msg.id);
      await audio.play();
      return;
    } catch {
      setLoadingTtsId(null);
    }

    // Fallback: browser Web Speech API with calm male voices.
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setToolNotice(
        lang === "ar"
          ? "المتصفح لا يدعم نطق النصوص."
          : "Text-to-speech is not supported in this browser.",
      );
      return;
    }

    const utterance = new SpeechSynthesisUtterance(cleanText);
    const voice = pickVoice(targetLang);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = targetLang === "ar" ? "ar-001" : "en-GB";
    }
    utterance.rate = targetLang === "ar" ? 0.92 : 0.85;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  const handleOcrFileChange = async (file: File | undefined) => {
    if (!file) return;
    setToolNotice(null);
    const allowed = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);
    if (!allowed.has(file.type)) {
      setToolNotice(
        lang === "ar"
          ? "يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP."
          : "Please select a JPG, PNG, or WEBP image.",
      );
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setToolNotice(
        lang === "ar"
          ? "حجم الصورة كبير جداً (الحد الأقصى 4 ميجابايت)."
          : "Image is too large (max 4 MB).",
      );
      return;
    }
    setOcrLoading(true);
    try {
      const imageBase64 = await fileToBase64(file);
      const res = await api.ocr.extract({
        imageBase64,
        mimeType: file.type as "image/jpeg" | "image/png" | "image/webp" | "image/heic" | "image/heif",
        language: messageLang,
      });
      const extracted = cleanOcrText(res.data.text);
      if (extracted) {
        setDraft((prev) => `${prev ? `${prev}\n` : ""}${extracted}`.slice(0, MAX_CHARS));
      }
    } catch (err) {
      setToolNotice(
        err instanceof ApiError
          ? translateError(err.code, lang, err.message)
          : translateError("OCR_FAILED", lang),
      );
    } finally {
      setOcrLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  useEffect(() => {
    setMessageLang(lang);
  }, [lang]);

  // Initial load of chats
  const fetchChats = useCallback(async (cursor?: string) => {
    if (cursor) {
      setLoadingMoreChats(true);
    } else {
      setLoadingChats(true);
    }
    try {
      const res = await api.chats.list(20, cursor);
      if (cursor) {
        setChats((prev) => {
          const seen = new Set(prev.map((c) => c.id));
          return [...prev, ...res.data.items.filter((c) => !seen.has(c.id))];
        });
      } else {
        setChats(res.data.items);
      }
      setChatsCursor(res.data.nextCursor);
    } catch {
      // handled gracefully by empty state
    } finally {
      setLoadingChats(false);
      setLoadingMoreChats(false);
    }
  }, []);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  // Load messages when active routeChatId changes
  const fetchMessages = useCallback(
    async (chatId: string, cursor?: string) => {
      if (cursor) {
        setLoadingOlder(true);
      } else {
        setLoadingMessages(true);
        setSendError(null);
      }
      try {
        const res = await api.messages.list(chatId, 30, cursor);
        if (cursor) {
          setMessages((prev) => [...res.data.items, ...prev]);
        } else {
          setMessages(res.data.items);
        }
        setMessagesCursor(res.data.nextCursor);
      } catch (err) {
        if (!cursor && err instanceof ApiError && err.code === "NOT_FOUND") {
          navigate("/app", { replace: true });
        }
      } finally {
        setLoadingMessages(false);
        setLoadingOlder(false);
      }
    },
    [navigate],
  );

  useEffect(() => {
    if (!routeChatId) {
      setMessages([]);
      setMessagesCursor(null);
      return;
    }
    fetchMessages(routeChatId);
  }, [routeChatId, fetchMessages]);

  useEffect(() => {
    if (!loadingOlder) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, sending, loadingOlder]);

  const handleNewChat = async () => {
    setSendError(null);
    try {
      const res = await api.chats.create();
      setChats((prev) => [res.data.chat, ...prev]);
      setSidebarOpen(false);
      navigate(`/app/chats/${res.data.chat.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setSendError({ message: translateError(err.code, lang, err.message), retryContent: "" });
      }
    }
  };

  const handleRenameSubmit = async (chatId: string) => {
    const trimmed = editingTitle.trim();
    if (!trimmed) {
      setEditingChatId(null);
      return;
    }
    try {
      const res = await api.chats.rename(chatId, trimmed);
      setChats((prev) => prev.map((c) => (c.id === chatId ? res.data.chat : c)));
    } finally {
      setEditingChatId(null);
    }
  };

  const handleDeleteConfirm = async (chatId: string) => {
    try {
      await api.chats.remove(chatId);
      setChats((prev) => prev.filter((c) => c.id !== chatId));
      setDeletingChatId(null);
      if (routeChatId === chatId) {
        navigate("/app", { replace: true });
      }
    } catch {
      setDeletingChatId(null);
    }
  };

  const sendMessage = async (rawContent: string) => {
    const content = rawContent.trim();
    if (!content || sending) return;

    setSending(true);
    setSendError(null);

    const optimisticTitle = deriveTitleFromQuestion(content);
    let targetChatId = routeChatId;
    try {
      if (!targetChatId) {
        const created = await api.chats.create();
        targetChatId = created.data.chat.id;
        setChats((prev) => [
          { ...created.data.chat, title: created.data.chat.title ?? optimisticTitle },
          ...prev,
        ]);
        navigate(`/app/chats/${targetChatId}`, { replace: true });
      } else {
        // Immediately show the generated title in sidebar & top bar as soon as the user sends.
        setChats((prev) =>
          prev.map((c) =>
            c.id === targetChatId && c.title === null ? { ...c, title: optimisticTitle } : c,
          ),
        );
      }

      setDraft("");
      const res = await api.messages.send(targetChatId, content, messageLang);
      if (res.rateLimit) setRateLimit(res.rateLimit);

      setMessages((prev) => [...prev, res.data.userMessage, res.data.assistantMessage]);

      // Refresh chats so auto-generated title and updatedAt ordering sync immediately in sidebar & top bar.
      const refreshedChat = await api.chats.get(targetChatId);
      setChats((prev) => {
        const rest = prev.filter((c) => c.id !== targetChatId);
        return [refreshedChat.data.chat, ...rest];
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setSendError({
          message: translateError(err.code, lang, err.message),
          retryContent: content,
        });
        if (targetChatId) {
          fetchMessages(targetChatId);
        }
      } else {
        setSendError({
          message: translateError("INTERNAL_ERROR", lang),
          retryContent: content,
        });
      }
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(draft);
  };

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/", { replace: true });
    }
  };

  const filteredChats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter((c) => (c.title || t.workspace.untitledChat).toLowerCase().includes(q));
  }, [chats, searchQuery, t.workspace.untitledChat]);

  const activeChat = chats.find((c) => c.id === routeChatId) ?? null;

  const initials = (user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`flex h-full w-72 shrink-0 flex-col border-e border-slate-200 bg-white transition-transform duration-200 max-lg:fixed max-lg:inset-y-0 max-lg:start-0 max-lg:z-40 max-lg:shadow-xl dark:border-slate-800 dark:bg-slate-900 ${
          sidebarOpen
            ? "max-lg:translate-x-0"
            : "max-lg:-translate-x-full max-lg:rtl:translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4 dark:border-slate-800">
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            <BrandLogo />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label={lang === "ar" ? "إغلاق القائمة" : "Close menu"}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2.5 p-3">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {t.workspace.newChat}
          </button>

          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.workspace.searchChats}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 ps-8 pe-3 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
            />
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
          {loadingChats ? (
            <div className="flex items-center justify-center py-8 text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : filteredChats.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-slate-400 dark:text-slate-500">
              {t.workspace.emptyChats}
            </p>
          ) : (
            filteredChats.map((chat) => {
              const active = chat.id === routeChatId;
              const isEditing = editingChatId === chat.id;
              const isDeleting = deletingChatId === chat.id;

              return (
                <div
                  key={chat.id}
                  className={`group rounded-xl px-2.5 py-2 transition ${
                    active
                      ? "bg-teal-50 text-teal-900 dark:bg-teal-950/70 dark:text-teal-200"
                      : "text-slate-700 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {isDeleting ? (
                    <div className="space-y-2 py-0.5">
                      <p className="text-[11px] font-medium leading-snug text-rose-700 dark:text-rose-300">
                        {t.workspace.confirmDelete}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteConfirm(chat.id)}
                          className="rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 cursor-pointer"
                        >
                          {t.workspace.delete}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingChatId(null)}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                        >
                          {t.workspace.cancel}
                        </button>
                      </div>
                    </div>
                  ) : isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleRenameSubmit(chat.id);
                      }}
                      className="flex items-center gap-1"
                    >
                      <input
                        autoFocus
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        maxLength={200}
                        className="w-full rounded-md border border-teal-400 bg-white px-2 py-1 text-xs outline-none dark:border-teal-600 dark:bg-slate-800 dark:text-white"
                      />
                      <button
                        type="submit"
                        title={t.workspace.save}
                        className="rounded-md p-1 text-teal-700 hover:bg-teal-100 dark:text-teal-400 dark:hover:bg-teal-950 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title={t.workspace.cancel}
                        onClick={() => setEditingChatId(null)}
                        className="rounded-md p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/app/chats/${chat.id}`}
                        onClick={() => setSidebarOpen(false)}
                        className="flex min-w-0 flex-1 items-center gap-2"
                      >
                        <MessageSquare
                          className={`h-3.5 w-3.5 shrink-0 ${
                            active ? "text-teal-700 dark:text-teal-400" : "text-slate-400"
                          }`}
                        />
                        <span className="truncate text-xs font-medium" dir="auto">
                          {chat.title || t.workspace.untitledChat}
                        </span>
                      </Link>
                      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                        <button
                          type="button"
                          title={t.workspace.rename}
                          onClick={() => {
                            setEditingChatId(chat.id);
                            setEditingTitle(chat.title || "");
                          }}
                          className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          title={t.workspace.delete}
                          onClick={() => setDeletingChatId(chat.id)}
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}

          {chatsCursor && (
            <button
              type="button"
              onClick={() => fetchChats(chatsCursor)}
              disabled={loadingMoreChats}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
            >
              {loadingMoreChats && <Loader2 className="h-3 w-3 animate-spin" />}
              {t.workspace.loadMoreChats}
            </button>
          )}
        </div>

        {/* User Footer */}
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-8 w-8 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800 dark:bg-teal-900 dark:text-teal-200">
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                  {user?.name}
                </div>
                <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  {user?.email}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Link
                to="/settings"
                title={t.nav.settings}
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <Settings className="h-4 w-4" />
              </Link>
              <button
                type="button"
                title={t.nav.logout}
                onClick={handleLogout}
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={lang === "ar" ? "فتح القائمة" : "Open menu"}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-slate-900 dark:text-white" dir="auto">
                {activeChat ? activeChat.title || t.workspace.untitledChat : t.brandSub}
              </h1>
              {rateLimit && (
                <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                  {rateLimit.remaining}/{rateLimit.limit} {t.workspace.rateLimitRemaining}
                </p>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {user?.role === "admin" && (
              <Link
                to="/admin"
                title={lang === "ar" ? "لوحة إدارة الأدوية" : "Admin Drug Catalog"}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{lang === "ar" ? "الأدمن" : "Admin"}</span>
              </Link>
            )}
            <ThemeToggle />
            <LanguageToggle />
            <Link
              to="/settings"
              title={t.nav.settings}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-teal-500/60 dark:hover:bg-slate-700"
            >
              <Settings className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.nav.logout}</span>
            </button>
          </div>
        </header>

        {/* Messages Feed */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
            {messagesCursor && (
              <div className="flex justify-center">
                <button
                  type="button"
                  disabled={loadingOlder}
                  onClick={() => routeChatId && fetchMessages(routeChatId, messagesCursor)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 shadow-xs transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                >
                  {loadingOlder && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {t.workspace.loadOlderMessages}
                </button>
              </div>
            )}

            {loadingMessages ? (
              <div className="flex justify-center py-16 text-slate-400">
                <Loader2 className="h-6 w-6 animate-spin text-teal-600 dark:text-teal-400" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-center sm:py-16">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white shadow-md shadow-teal-700/20">
                  <Sparkles className="h-7 w-7" />
                </div>
                <h2 className="text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
                  {t.workspace.emptyMessagesTitle}
                </h2>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm dark:text-slate-400">
                  {t.workspace.emptyMessagesSubtitle}
                </p>

                <div className="mt-7 grid w-full max-w-xl gap-2.5 sm:grid-cols-2">
                  {t.workspace.suggestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 text-start text-xs font-medium text-slate-700 shadow-xs transition hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-600 dark:hover:bg-teal-950/40 cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                {/* Quick mock test pills */}
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                  {["#insufficient", "#fail", "#timeout"].map((flag) => (
                    <button
                      key={flag}
                      type="button"
                      onClick={() =>
                        setDraft((prev) =>
                          prev
                            ? `${prev} ${flag}`
                            : lang === "ar"
                              ? `سؤال تجريبي ${flag}`
                              : `Test query ${flag}`,
                        )
                      }
                      className="rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-teal-500 dark:hover:text-teal-300 cursor-pointer"
                    >
                      {flag}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                  >
                    <div
                      dir="auto"
                      className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs sm:max-w-[82%] ${
                        isUser
                          ? "rounded-ee-sm bg-teal-700 text-white dark:bg-teal-600"
                          : "rounded-es-sm border border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                      }`}
                    >
                      <div className="mb-1.5 flex items-center gap-2 text-[10px]">
                        <span
                          className={`font-semibold uppercase ${
                            isUser ? "text-teal-200" : "text-slate-400"
                          }`}
                        >
                          {msg.language}
                        </span>
                        {msg.status === "completed" && !isUser && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            {t.workspace.statusCompleted}
                          </span>
                        )}
                        {msg.status === "pending" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
                            <Clock className="h-2.5 w-2.5" />
                            {t.workspace.statusPending}
                          </span>
                        )}
                        {msg.status === "failed" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-1.5 py-0.5 font-semibold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                            <AlertCircle className="h-2.5 w-2.5" />
                            {t.workspace.statusFailed}
                          </span>
                        )}
                      </div>
                      <p className="whitespace-pre-wrap">
                        {isUser ? msg.content : humanizeAssistantText(msg.content)}
                      </p>
                      {!isUser && msg.status === "completed" && (
                        <div className="mt-2 flex items-center justify-end border-t border-slate-100 pt-1.5 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => toggleSpeakMessage(msg)}
                            title={
                              speakingId === msg.id
                                ? lang === "ar"
                                  ? "إيقاف القراءة"
                                  : "Stop speaking"
                                : lang === "ar"
                                  ? "قراءة الإجابة بالصوت"
                                  : "Read answer aloud"
                            }
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                              speakingId === msg.id
                                ? "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300"
                                : "text-slate-400 hover:bg-slate-100 hover:text-teal-700 dark:hover:bg-slate-800 dark:hover:text-teal-300"
                            }`}
                          >
                            {loadingTtsId === msg.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" />
                            ) : speakingId === msg.id ? (
                              <Square className="h-3 w-3 fill-current" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {loadingTtsId === msg.id
                                ? lang === "ar"
                                  ? "جارٍ…"
                                  : "Loading…"
                                : speakingId === msg.id
                                  ? lang === "ar"
                                    ? "إيقاف"
                                    : "Stop"
                                  : lang === "ar"
                                    ? "استماع"
                                    : "Listen"}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>

                    {!isUser && msg.insufficientEvidence && (
                      <div className="mt-2 flex w-full max-w-[90%] items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900 sm:max-w-[82%] dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <div>
                          <div className="font-bold">{t.workspace.insufficientBannerTitle}</div>
                          <p className="mt-0.5 text-amber-800 dark:text-amber-300">
                            {t.workspace.insufficientBannerBody}
                          </p>
                        </div>
                      </div>
                    )}

                    {!isUser && msg.sources.length > 0 && (
                      <div className="w-full max-w-[90%] sm:max-w-[82%]">
                        <SourcesPanel sources={msg.sources} />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-es-sm border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-500 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin text-teal-600 dark:text-teal-400" />
                  <span className="animate-pulse-soft">{t.workspace.sending}</span>
                </div>
              </div>
            )}

            {sendError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span className="font-medium">{sendError.message}</span>
                </div>
                {sendError.retryContent && (
                  <button
                    type="button"
                    onClick={() => sendMessage(sendError.retryContent)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-rose-700 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    {t.workspace.retry}
                  </button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Composer */}
        <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4 dark:border-slate-800 dark:bg-slate-900">
          <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
            {toolNotice && (
              <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
                <span>{toolNotice}</span>
                <button
                  type="button"
                  onClick={() => setToolNotice(null)}
                  className="text-amber-600 hover:text-amber-900 dark:text-amber-400 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-teal-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-500/15 dark:border-slate-700 dark:bg-slate-800/70 dark:focus-within:border-teal-500 dark:focus-within:bg-slate-800">
              <textarea
                ref={textareaRef}
                rows={2}
                value={draft}
                maxLength={MAX_CHARS}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(draft);
                  }
                }}
                placeholder={t.workspace.inputPlaceholder}
                dir="auto"
                className="min-h-[56px] max-h-[240px] w-full resize-none bg-transparent px-2.5 py-1.5 text-sm leading-relaxed text-slate-900 outline-none placeholder:text-slate-400 transition-[height] duration-100 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              <div className="flex items-center justify-between gap-2 pt-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
                    {(["ar", "en"] as Language[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setMessageLang(code)}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase transition cursor-pointer ${
                          messageLang === code
                            ? "bg-teal-700 text-white dark:bg-teal-600"
                            : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                        }`}
                      >
                        {code}
                      </button>
                    ))}
                  </div>

                  {/* Voice-to-Text (STT) — writes straight into textbox, never sends audio */}
                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    title={
                      recording
                        ? lang === "ar"
                          ? "إيقاف التسجيل"
                          : "Stop voice input"
                        : lang === "ar"
                          ? "تحدث لكتابة السؤال في المربع"
                          : "Speak to type into message box"
                    }
                    className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition cursor-pointer ${
                      recording
                        ? "border-rose-300 bg-rose-50 text-rose-700 animate-pulse dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                        : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    }`}
                  >
                    {recording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                    <span className="hidden sm:inline">
                      {recording ? (lang === "ar" ? "جارٍ…" : "Listening…") : lang === "ar" ? "صوت" : "Voice"}
                    </span>
                  </button>

                  {/* Gemini OCR — extracts text into textbox, never sends image to RAG */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => handleOcrFileChange(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    disabled={ocrLoading}
                    onClick={() => fileInputRef.current?.click()}
                    title={
                      lang === "ar"
                        ? "تصوير دواء أو رفع صورة لاستخراج النص (OCR)"
                        : "Scan medication image to extract text (OCR)"
                    }
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-600 transition hover:border-teal-300 hover:text-teal-800 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                  >
                    {ocrLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" />
                    ) : (
                      <Camera className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">OCR</span>
                  </button>

                  <span
                    className={`font-mono text-[10px] ${
                      draft.length > MAX_CHARS * 0.9 ? "text-amber-600 dark:text-amber-400" : "text-slate-400"
                    }`}
                  >
                    {draft.length}/{MAX_CHARS}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-500 cursor-pointer"
                >
                  {sending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  {t.workspace.send}
                </button>
              </div>
            </div>
            <p className="mt-2 text-center text-[10px] text-slate-400 dark:text-slate-500">
              {t.disclaimer.body}
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}

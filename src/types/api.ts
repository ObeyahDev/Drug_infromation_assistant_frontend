export type Language = "ar" | "en";

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "INVALID_CREDENTIALS"
  | "GOOGLE_TOKEN_INVALID"
  | "REFRESH_TOKEN_INVALID"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "EMAIL_TAKEN"
  | "PASSWORD_NOT_SET"
  | "MESSAGE_IN_PROGRESS"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR"
  | "RAG_UNAVAILABLE"
  | "GOOGLE_AUTH_DISABLED"
  | "RAG_TIMEOUT"
  | "NETWORK_ERROR";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  avatarUrl: string | null;
  preferredLanguage: Language;
  hasPassword: boolean;
  createdAt: string;
}

export interface PublicChat {
  id: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicSource {
  documentId: string;
  chunkId: string;
  title: string;
  sourceUrl: string | null;
  excerpt: string | null;
  relevanceScore: number | null;
}

export interface PublicMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  language: Language;
  status: "pending" | "completed" | "failed";
  insufficientEvidence: boolean;
  sources: PublicSource[];
  createdAt: string;
}

export interface PageResult<T> {
  items: T[];
  nextCursor: string | null;
}

export interface SessionData {
  user: PublicUser;
  accessToken: string;
  isNewUser?: boolean;
}

export interface SendMessageResult {
  userMessage: PublicMessage;
  assistantMessage: PublicMessage;
  sources: PublicSource[];
  insufficientEvidence: boolean;
}

export interface HealthData {
  status: "ok" | "degraded";
  database: "ok" | "unavailable";
  uptimeSeconds: number;
}

export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset?: number;
}

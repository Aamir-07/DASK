import type { User } from "@/store/auth";

const TOKEN_KEY = "neuroplan-token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

type ApiUser = User & {
  createdAt?: string;
  lastLoginAt?: string;
};

const toUser = (u: ApiUser): User => ({
  id: u.id,
  name: u.name,
  email: u.email,
  grade: u.grade,
  subjects: u.subjects,
  avatar: u.avatar,
});

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(path, { ...options, headers });
  } catch {
    throw new Error("Cannot reach server. Run npm run dev:all to start the app and database server.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data as T;
}

export const apiRegister = async (payload: {
  name: string;
  email: string;
  password: string;
  grade?: string;
  subjects?: string[];
}) => {
  const data = await request<{ user: ApiUser; token: string }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  setToken(data.token);
  return toUser(data.user);
};

export const apiLogin = async (email: string, password: string) => {
  const data = await request<{ user: ApiUser; token: string }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setToken(data.token);
  return toUser(data.user);
};

export const apiGetMe = async () => {
  const data = await request<{ user: ApiUser }>("/api/auth/me");
  return toUser(data.user);
};

export const apiUpdateProfile = async (payload: { name: string; email: string; grade?: string }) => {
  const data = await request<{ user: ApiUser }>("/api/auth/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return toUser(data.user);
};

export type AIPlanResponse = {
  aiWeeklyPlan: Array<{
    day: string;
    blocks: Array<{ time: string; subjectId: string; duration: number }>;
  }>;
  aiRecommendations: Array<{
    id: string;
    subjectId: string;
    text: string;
    urgency: "high" | "medium" | "low";
  }>;
  optimalHours: Array<{ hour: string; focus: number }>;
  weakSpots: Array<{
    subjectId: string;
    name: string;
    urgency: "high" | "medium" | "low";
    score: number;
  }>;
  confidence: number;
  bestFocusWindow: { label: string; avgFocus: number };
  model?: string;
};

export const apiGenerateAIPlan = async (payload: Record<string, unknown>) => {
  return request<AIPlanResponse>("/api/ai/generate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export const apiSendChatMessage = async (messages: ChatMessage[]) => {
  return request<{ reply: string }>("/api/ai/chat", {
    method: "POST",
    body: JSON.stringify({ messages }),
  });
};


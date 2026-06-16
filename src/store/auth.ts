import { create } from "zustand";
import { apiGetMe, clearToken, getToken } from "@/lib/api";

export interface User {
  id: string;
  name: string;
  email: string;
  grade?: string;
  subjects?: string[];
  avatar?: string;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (u: User) => void;
  logout: () => void;
  restoreSession: () => Promise<void>;
}

const KEY = "neuroplan-user";
const initial = (): User | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
};

export const useAuth = create<AuthState>((set) => ({
  user: initial(),
  loading: false,

  login: (user) => {
    localStorage.setItem(KEY, JSON.stringify(user));
    set({ user });
  },

  logout: () => {
    localStorage.removeItem(KEY);
    clearToken();
    set({ user: null });
  },

  restoreSession: async () => {
    if (!getToken()) return;
    set({ loading: true });
    try {
      const user = await apiGetMe();
      localStorage.setItem(KEY, JSON.stringify(user));
      set({ user, loading: false });
    } catch {
      clearToken();
      localStorage.removeItem(KEY);
      set({ user: null, loading: false });
    }
  },
}));

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "../api/client";

export interface User {
  id: number | string;
  name: string;
  username: string;
  email: string;
  role: "user" | "moderator" | "admin";
  avatarUrl?: string;
}

export type LoginCredentials = Record<string, string>;

interface RegisterData {
  name: string;
  username: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
}

const MOCK = import.meta.env.VITE_MOCK_AUTH === "true";
const mockUser: User = {
  id: 1,
  name: "Іванка",
  username: "ivanka",
  email: "ivanka@example.com",
  role: "user",
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(!MOCK);

  const refresh = useCallback(async () => {
    try {
      setUser(await api.get<User>("/users/me"));
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    if (MOCK) return;
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  async function login(credentials: LoginCredentials) {
    if (MOCK) {
      setUser(mockUser);
      return;
    }
    await api.post("/auth/login", credentials);
    setUser(await api.get<User>("/users/me"));
  }

  // Після реєстрації користувача не логінимо: він переходить на форму входу
  async function register(data: RegisterData) {
    if (MOCK) return;
    await api.post("/auth/register", data);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
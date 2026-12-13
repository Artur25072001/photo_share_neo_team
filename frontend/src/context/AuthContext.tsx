import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "../api/client";
import { LOGIN_BY } from "../config/auth";

export interface User {
  id: number | string;
  name: string;
  username: string;
  email: string;
  role: "user" | "moderator" | "admin";
  avatarUrl?: string;
  phone?: string;
  birthday?: string;
  bio?: string;
  createdAt?: string;
}

export interface LoginCredentials {
  email?: string;
  username?: string;
  password: string;
}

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
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

const MOCK = import.meta.env.VITE_MOCK_AUTH === "true";
const mockUser: User = {
  id: 1,
  name: "Іванка",
  username: "ivanka",
  email: "ivanka@example.com",
  role: "user",
  phone: "",
  birthday: "",
  bio: "Приєднуйся до мене у візуальні подорожі емоцій, історій та натхнення.",
  createdAt: "2025-03-25T10:00:00.000Z",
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

  async function register(data: RegisterData) {
    if (MOCK) {
      setUser(mockUser);
      return;
    }
    await api.post("/auth/register", data);
    await login({ [LOGIN_BY]: data[LOGIN_BY], password: data.password });
  }

  async function logout() {
    if (!MOCK) {
      try {
        // Вихід входить у MVP2 бекенду; якщо ендпоінта ще нема, просто очищаємо стан
        await api.post("/auth/logout");
      } catch {
        // ігноруємо помилку
      }
    }
    setUser(null);
  }

  function updateUser(next: User) {
    setUser(next);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
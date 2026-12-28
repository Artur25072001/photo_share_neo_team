import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "../api/client";
import type { User } from "../api/types";

export type { User };

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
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
// У режимі без бекенду роль можна змінити в .env.local: VITE_MOCK_ROLE=admin (або moderator)
const mockRole: User["role"] =
  import.meta.env.VITE_MOCK_ROLE === "admin"
    ? "admin"
    : import.meta.env.VITE_MOCK_ROLE === "moderator"
      ? "moderator"
      : "user";
const mockUser: User = {
  id: "u-ivanka",
  name: "Іванка",
  username: "ivanka",
  email: "ivanka@example.com",
  role: mockRole,
  isActive: true,
  createdAt: "2025-03-03T10:00:00.000Z",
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
    // POST /auth/login ставить httpOnly-cookie і повертає користувача
    setUser(await api.post<User>("/auth/login", credentials));
  }

  async function register(data: RegisterData) {
    if (MOCK) {
      setUser(mockUser);
      return;
    }
    // Реєстрація cookie не ставить, тому після неї входимо автоматично
    await api.post("/auth/register", data);
    await login({ email: data.email, password: data.password });
  }

  async function logout() {
    if (!MOCK) {
      try {
        // Ендпоінта виходу в бекенді поки немає (MVP2), помилку ігноруємо
        await api.post("/auth/logout");
      } catch {
        // ігноруємо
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

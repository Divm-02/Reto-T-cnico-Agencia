import { createContext, useContext, useState, type ReactNode } from "react";
import { api, setToken } from "./api";
import type { Role } from "./types";

interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  agencyId: number | null;
}

interface RegisterData {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

interface AuthValue {
  user: SessionUser | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

function loadUser(): SessionUser | null {
  try {
    return JSON.parse(localStorage.getItem("user") ?? "null");
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(loadUser);

  function startSession(res: { token: string; user: SessionUser }) {
    setToken(res.token);
    localStorage.setItem("user", JSON.stringify(res.user));
    setUser(res.user);
  }

  async function login(email: string, password: string) {
    startSession(await api("/auth/login", { method: "POST", body: { email, password } }));
  }

  async function register(data: RegisterData) {
    startSession(await api("/auth/register", { method: "POST", body: data }));
  }

  function logout() {
    setToken(null);
    localStorage.removeItem("user");
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
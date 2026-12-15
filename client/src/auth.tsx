import { createContext, useContext, useState, type ReactNode } from "react";
import { api, setToken } from "./api";
import type { Role } from "./types";

interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

interface AuthValue {
  user: SessionUser | null;
  login: (email: string, password: string) => Promise<void>;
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

  async function login(email: string, password: string) {
    const res = await api<{ token: string; user: SessionUser }>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    setToken(res.token);
    localStorage.setItem("user", JSON.stringify(res.user));
    setUser(res.user);
  }

  function logout() {
    setToken(null);
    localStorage.removeItem("user");
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
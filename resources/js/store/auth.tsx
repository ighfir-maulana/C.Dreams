import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { getToken, isTokenValid, logout as clearSession, setToken } from "@/lib/auth";
import useTokenRefresh from "@/hooks/useTokenRefresh";

export interface AuthUser {
  uuid: string;
  name: string;
  email: string;
  phone: string | null;
  locale: string;
  role: { name: string; slug: string } | null;
}

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  phone?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (input: RegisterInput) => Promise<AuthUser>;
  logout: () => Promise<void>;
  setUser: (u: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/** Menjaga token tetap segar; hanya dipasang saat ada sesi (agar tamu tidak ter-logout). */
function TokenKeeper() {
  useTokenRefresh();
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | null>(getToken());
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(isTokenValid(getToken()));

  useEffect(() => {
    const sync = () => setTokenState(getToken());
    window.addEventListener("token-changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("token-changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (!isTokenValid(token)) {
      setUser(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .get<AuthUser>("/me")
      .then((r) => setUser(r.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [token]);

  const accept = useCallback((data: { access_token: string; user: AuthUser }) => {
    setToken(data.access_token);
    setUser(data.user);
    setLoading(false);
    return data.user;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAdmin: !!user?.role && ["admin", "superadmin"].includes(user.role.slug),
      login: async (email, password) =>
        accept((await api.post("/login", { email, password })).data),
      register: async (input) => accept((await api.post("/register", input)).data),
      logout: async () => {
        try {
          await api.post("/logout");
        } catch {
          /* token sudah tidak valid: abaikan */
        }
        setUser(null);
        clearSession();
      },
      setUser,
    }),
    [user, loading, accept],
  );

  return (
    <AuthContext.Provider value={value}>
      {isTokenValid(token) && <TokenKeeper />}
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

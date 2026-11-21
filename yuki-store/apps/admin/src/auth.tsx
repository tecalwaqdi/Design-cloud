import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "./api";

export interface Me {
  id: string;
  name: string;
  email: string;
  isOwner: boolean;
  permissions: string[];
}

const Ctx = createContext<{ me: Me | null; loading: boolean; refresh: () => Promise<void>; can: (p: string) => boolean; logout: () => Promise<void> }>(null!);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try {
      setMe(await api<Me>("/auth/me"));
    } catch {
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    refresh();
    const h = () => setMe(null);
    window.addEventListener("yk:unauthorized", h);
    return () => window.removeEventListener("yk:unauthorized", h);
  }, [refresh]);
  const logout = async () => {
    await api("/auth/logout", { body: {} }).catch(() => {});
    setMe(null);
  };
  return <Ctx.Provider value={{ me, loading, refresh, can: (p) => !!me?.permissions.includes(p), logout }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

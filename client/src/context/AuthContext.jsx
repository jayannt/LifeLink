import { createContext, useContext, useEffect, useState, useCallback } from "react";
import api from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On boot, restore the locally-stored user then refresh from /auth/me so the
  // latest role / status / permissions are used.
  const refreshMe = useCallback(async (token) => {
    try {
      const { data } = await api.get("/auth/me", {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      // Preserve the token from storage.
      const stored = JSON.parse(localStorage.getItem("lifelink_user") || "{}");
      const merged = { ...data, token: stored.token || token };
      localStorage.setItem("lifelink_user", JSON.stringify(merged));
      setUser(merged);
      return merged;
    } catch {
      // token invalid — clear it
      localStorage.removeItem("lifelink_user");
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem("lifelink_user");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setUser(parsed);
        if (parsed.token) refreshMe(parsed.token);
      } catch {
        localStorage.removeItem("lifelink_user");
      }
    }
    setLoading(false);
  }, [refreshMe]);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("lifelink_user", JSON.stringify(data));
    setUser(data);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    localStorage.setItem("lifelink_user", JSON.stringify(data));
    setUser(data);
    return data;
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* ignore */
    }
    localStorage.removeItem("lifelink_user");
    setUser(null);
  };

  const hasPermission = (perm) => {
    if (!user) return false;
    if (user.permissions) return user.permissions.includes(perm);
    return false;
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshMe, hasPermission }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

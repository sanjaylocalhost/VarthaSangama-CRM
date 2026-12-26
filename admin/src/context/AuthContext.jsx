import { createContext, useContext, useEffect, useState } from "react";
import { api, clearToken, getToken, setToken } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      const token = getToken();
      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const data = await api.me();
        if (active) setUser(data.user);
      } catch {
        clearToken();
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadUser();
    return () => {
      active = false;
    };
  }, []);

  async function login(email, password) {
    const data = await api.login(email, password);
    if (data.requiresTwoFactor || data.requiresTwoFactorSetup) {
      return data;
    }
    if (data.token && data.user) {
      setToken(data.token);
      setUser(data.user);
    }
    return data;
  }

  async function verifyTwoFactor(preAuthToken, code) {
    const data = await api.verifyTwoFactor(preAuthToken, code);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    clearToken();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, verifyTwoFactor, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}

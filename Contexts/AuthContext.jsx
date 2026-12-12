"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api, { clearAuth, setAccessToken } from "@/services/axios";
import {
  getCurentUser,
  refreshAuthSession,
  logoutUser,
} from "@/services/auth/auth.service";

const AuthContext = createContext(null);

const getStoredUser = () => {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const storedUser = localStorage.getItem("user");
    return storedUser ? JSON.parse(storedUser) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(getStoredUser);
  const [loading, setLoading] = useState(() => !getStoredUser());


  const logout = async () => {
    try {
      await logoutUser();
    } catch (err) {
      console.error("Logout request failed:", err);
    } finally {
      setUser(null);
      clearAuth();
      localStorage.removeItem("user");
      localStorage.setItem("_logout", "true");
      window.location.href = "/";
    }
  };

  const fetchUser = useCallback(async () => {
    const res = await getCurentUser();
    const currentUser = res.data?.user || null;

    setUser(currentUser);

    if (currentUser) {
      localStorage.setItem("user", JSON.stringify(currentUser));
    } else {
      localStorage.removeItem("user");
    }

    return currentUser;
  }, []);

  // The login / verify responses only carry { id, email, username } — no role
  // or credits — so the full profile is fetched right away. Until then the
  // partial user keeps the UI logged in; afterwards admin links, credits etc.
  // appear without a page refresh.
  const login = useCallback(
    ({ user: loggedInUser, accessToken, token }) => {
      setAccessToken(accessToken || token || null);
      setUser(loggedInUser);
      localStorage.setItem("user", JSON.stringify(loggedInUser));
      return fetchUser().catch((err) => {
        console.error("Couldn't load the full profile after login:", err);
        return loggedInUser;
      });
    },
    [fetchUser],
  );

  const refreshCurrentUser = useCallback(async () => {
    try {
      const res = await refreshAuthSession();
      setAccessToken(res.data.accessToken);
      return await fetchUser();
    } catch (err) {
      clearAuth();
      setUser(null);
      localStorage.removeItem("user");
      return null;
    }
  }, [fetchUser]);

  useEffect(() => {
    const initAuth = async () => {
      const wasLoggedOut = localStorage.getItem("_logout");
      if (wasLoggedOut) {
        localStorage.removeItem("_logout");
        setLoading(false);
        return;
      }
      await refreshCurrentUser();
      setLoading(false);
    };

    initAuth();
  }, [refreshCurrentUser]);

  const updateCreditsBalance = useCallback((newBalance) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        creditsBalance: typeof newBalance === "function" ? newBalance(prev.creditsBalance || 0) : newBalance,
      };
      if (typeof window !== "undefined") {
        localStorage.setItem("user", JSON.stringify(updated));
      }
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        creditsBalance: user?.creditsBalance ?? 0,
        updateCreditsBalance,
        login,
        logout,
        loading,
        isAuthenticated: !!user,
        refreshCurrentUser,
        refreshUser: fetchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

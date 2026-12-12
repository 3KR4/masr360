"use client";
import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/Contexts/AuthContext";
import { goToLogin } from "@/utils/loginRedirect";

/**
 * Login gate for guests.
 *
 * - `useRequireAuth({ page: true })` on account-only pages (cart, orders…):
 *   once auth has loaded, a guest is sent to login and returns here after.
 * - `const requireAuth = useRequireAuth()` before an action that needs an
 *   account: `if (!requireAuth()) return;` sends a guest to login instead of
 *   firing a request that would fail.
 */
export default function useRequireAuth({ page = false } = {}) {
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (page && !loading && !isAuthenticated) goToLogin(router);
  }, [page, loading, isAuthenticated, router]);

  return useCallback(() => {
    if (isAuthenticated) return true;
    // Still restoring the session: don't redirect, just ignore the tap
    if (!loading) goToLogin(router);
    return false;
  }, [isAuthenticated, loading, router]);
}

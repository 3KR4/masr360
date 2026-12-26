"use client";
import { useCallback, useEffect, useState } from "react";
import { getCreditSettings } from "@/services/credits/credits.service";

// The rate rarely changes and several screens need it, so one answer is shared
// for a few minutes. The checkout asks again right before placing an order.
const MAX_AGE = 5 * 60 * 1000;
let cached = null;
let inflight = null;

const load = ({ force = false } = {}) => {
  if (!force && cached && Date.now() - cached.at < MAX_AGE) {
    return Promise.resolve(cached.settings);
  }
  if (!inflight) {
    inflight = getCreditSettings()
      .then((settings) => {
        cached = { settings, at: Date.now() };
        return settings;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
};

/**
 * What a credit is worth and how much of an order it may pay.
 * `enabled: false` holds the request back (guests, empty balances).
 * `refresh()` skips the shared answer and resolves with the new settings;
 * `apply(settings)` shares ones that were just saved.
 */
export default function useCreditSettings({ enabled = true } = {}) {
  const [settings, setSettings] = useState(() => cached?.settings || null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    load().then(
      (next) => {
        if (!alive) return;
        setSettings(next);
        setFailed(false);
      },
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [enabled]);

  const refresh = useCallback(async () => {
    try {
      const next = await load({ force: true });
      setSettings(next);
      setFailed(false);
      return next;
    } catch (err) {
      setFailed(true);
      throw err;
    }
  }, []);

  const apply = useCallback((next) => {
    cached = { settings: next, at: Date.now() };
    setSettings(next);
  }, []);

  return { settings, loading: enabled && !settings && !failed, failed, refresh, apply };
}

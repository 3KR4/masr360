"use client";
import { useMemo, useState } from "react";
import useCreditSettings from "@/hooks/client/useCreditSettings";
import { canRedeem, getRedeemPlan, wholeCredits } from "@/utils/credits";

// What the customer picked survives a refresh, like the delivery details:
// per tab, per account, until the order is placed.
const storageKey = (userId) => `m360:checkout-credits:${userId}`;
const NOTHING = { on: false, amount: null };

const readChoice = (userId) => {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(storageKey(userId)) || "null");
    if (!saved) return NOTHING;
    return {
      on: saved.on === true,
      amount: Number.isFinite(saved.amount) ? saved.amount : null,
    };
  } catch {
    return NOTHING;
  }
};

/**
 * Paying an order with credits, from the customer's side.
 *
 * status: empty (no balance) | loading | failed | paused (admin cap is 0) | ready
 * plan:   how the order splits right now (see getRedeemPlan)
 * An `amount` of null means "as many as this order can take", so it follows the
 * cart when it changes.
 */
export default function useCheckoutCredits({ userId, balance, total }) {
  const { settings, failed, refresh } = useCreditSettings({ enabled: !!userId });
  // userId only exists in the browser, so sessionStorage is safe to read here
  const saved = useMemo(() => (userId ? readChoice(userId) : NOTHING), [userId]);
  const [picked, setPicked] = useState(null);
  const choice = picked || saved;

  const choose = (next) => {
    setPicked(next);
    try {
      window.sessionStorage.setItem(storageKey(userId), JSON.stringify(next));
    } catch {
      /* storage blocked: the choice just won't survive a refresh */
    }
  };

  const plan = useMemo(
    () =>
      getRedeemPlan({
        balance,
        total,
        settings,
        requested: choice.amount,
        enabled: choice.on,
      }),
    [balance, total, settings, choice.amount, choice.on],
  );

  let status = "ready";
  if (!(wholeCredits(balance) > 0)) status = "empty";
  else if (!settings) status = failed ? "failed" : "loading";
  else if (!canRedeem(settings)) status = "paused";

  return {
    status,
    settings,
    balance,
    plan,
    enabled: status === "ready" && choice.on,
    // turning it on always starts from the most the order can take
    toggle: (on) => choose({ on, amount: null }),
    setAmount: (amount) => choose({ on: true, amount }),
    reset: () => {
      setPicked(NOTHING);
      try {
        window.sessionStorage.removeItem(storageKey(userId));
      } catch {
        /* nothing was stored */
      }
    },
    refresh,
    /** Asks the API again; false when the rate or the cap moved meanwhile. */
    confirmRate: async () => {
      const next = await refresh();
      return (
        next.egpPerCredit === settings?.egpPerCredit &&
        next.maxRedeemPercent === settings?.maxRedeemPercent
      );
    },
  };
}

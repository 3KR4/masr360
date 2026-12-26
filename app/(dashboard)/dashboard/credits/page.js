"use client";
import "@/styles/dashboard/credits.css";
import { startTransition, useCallback, useContext, useOptimistic, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import CreditRules from "@/components/dashboard/credits/CreditRules";
import CustomerList from "@/components/dashboard/credits/CustomerList";
import CustomerCredits from "@/components/dashboard/credits/CustomerCredits";
import { dashboard } from "@/Contexts/dashboard";
import { isObjectId } from "@/utils/credits";

/** Applies a change as one movement (view transition), where the browser can. */
const morph = (change) => {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || !document.startViewTransition) change();
  else document.startViewTransition(() => flushSync(change));
};

/**
 * What credits are worth, and every customer's balance. The customers have the
 * whole width until one is picked, then they move aside for that one.
 * The open customer lives in the URL (?user=<id>), so orders can link to one.
 */
export default function DashboardCreditsPage() {
  const router = useRouter();
  const { searchParams } = useContext(dashboard);
  const inUrl = searchParams.get("user");
  // a click shows right away, and the URL catches up
  const [userId, showUser] = useOptimistic(isObjectId(inUrl) ? inUrl : null);

  // the row that was clicked: its name shows while the history loads
  const [picked, setPicked] = useState(null);
  // balances read or changed here are newer than the ones in the list
  const [balances, setBalances] = useState({});

  const open = (user) => {
    const id = user?._id || null;
    const change = () => {
      setPicked(user);
      startTransition(() => {
        showUser(id);
        router.push(`/dashboard/credits${id ? `?user=${id}` : ""}`, { scroll: false });
      });
    };
    // only the first pick and the way back resize the list
    if (Boolean(id) === Boolean(userId)) change();
    else morph(change);
  };

  const syncBalance = useCallback(
    (id, balance) =>
      setBalances((prev) => (prev[id] === balance ? prev : { ...prev, [id]: balance })),
    [],
  );

  return (
    <div className="body dcr">
      <CreditRules />

      <div className={`dcr-customers ${userId ? "has-open" : ""}`}>
        <CustomerList openId={userId} balances={balances} onOpen={open} />

        {userId && (
          <CustomerCredits
            key={userId}
            userId={userId}
            picked={picked?._id === userId ? picked : null}
            onBack={() => open(null)}
            onBalance={syncBalance}
          />
        )}
      </div>
    </div>
  );
}

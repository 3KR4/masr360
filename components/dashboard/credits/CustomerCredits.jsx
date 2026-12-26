"use client";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { FaArrowLeft, FaXmark } from "react-icons/fa6";
import CreditCoin from "@/components/credits/CreditCoin";
import CreditsHistory from "@/components/credits/CreditsHistory";
import AdjustCredits from "@/components/dashboard/credits/AdjustCredits";
import { initialOf } from "@/components/dashboard/credits/CustomerList";
import { useAuth } from "@/Contexts/AuthContext";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import useCreditSettings from "@/hooks/client/useCreditSettings";
import useRollingNumber from "@/hooks/client/useRollingNumber";
import { formatWorth } from "@/components/orders/orderHelpers";
import { creditsUnit, formatCredits } from "@/utils/credits";

/** One customer: who they are, their balance, a way to change it, and its history. */
export default function CustomerCredits({ userId, picked, onBack, onBalance }) {
  const { locale } = useContext(mainContext);
  const c = useTranslate().dashboard.credits.customers;
  const { user: me, updateCreditsBalance } = useAuth();
  const { settings } = useCreditSettings();
  const [user, setUser] = useState(picked);
  const [balance, setBalance] = useState(picked?.creditsBalance ?? null);
  const [missing, setMissing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const shown = useRollingNumber(balance ?? 0, 700);
  const isMe = me?._id === userId;
  const topRef = useRef(null);

  // picked from further down the list: start at the top of the customer
  useEffect(() => {
    if (topRef.current?.getBoundingClientRect().top < 0) {
      topRef.current.scrollIntoView({ block: "start" });
    }
  }, []);

  const readBalance = useCallback(
    (next) => {
      setBalance(next);
      onBalance(userId, next);
      if (isMe) updateCreditsBalance(next);
    },
    [userId, isMe, onBalance, updateCreditsBalance],
  );

  const onLoaded = useCallback(
    (history) => {
      if (history.user) setUser(history.user);
      readBalance(history.balance);
    },
    [readBalance],
  );

  const onFailed = useCallback((err) => {
    if ([400, 404].includes(err?.response?.status)) setMissing(true);
  }, []);

  // the same way out twice, one per layout (styles/dashboard/credits.css): a line
  // above when the customer has the page, a cross when the list is beside it
  const back = (
    <button type="button" className="dcr-back" onClick={onBack}>
      <FaArrowLeft aria-hidden="true" /> {c.back}
    </button>
  );
  const close = (
    <button
      type="button"
      className="dcr-close"
      onClick={onBack}
      aria-label={c.back}
      title={c.back}
    >
      <FaXmark aria-hidden="true" />
    </button>
  );

  if (missing) {
    return (
      <div className="dcr-open">
        {back}
        <div className="dcr-card dcr-missing">
          {close}
          <h3>{c.missing}</h3>
          <p>{c.missingText}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dcr-open" ref={topRef}>
      {back}
      <section className="dcr-card dcr-customer">
        <div className="dcr-person">
          <span className="dcr-avatar" aria-hidden="true">
            {initialOf(user?.username)}
          </span>
          <div className="dcr-who">
            <h2 dir="auto">{user?.username || "…"}</h2>
            <small dir="auto">{user?.email}</small>
          </div>
          <div className={`dcr-balance ${balance === null ? "is-loading" : ""}`}>
            <CreditCoin size={44} />
            <p>
              <strong>{formatCredits(shown)}</strong> {creditsUnit(balance ?? 0, locale)}
              {settings && (
                <small>{formatWorth(balance ?? 0, settings, locale)}</small>
              )}
            </p>
          </div>
          {close}
        </div>

        {balance !== null && user && (
          <AdjustCredits
            userId={userId}
            name={user.username}
            balance={balance}
            onAdjusted={readBalance}
            onReload={() => setReloadKey((n) => n + 1)}
          />
        )}
      </section>

      <CreditsHistory
        userId={userId}
        reloadKey={reloadKey}
        onLoaded={onLoaded}
        onFailed={onFailed}
      />
    </div>
  );
}

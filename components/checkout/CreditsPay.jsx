"use client";
import "@/styles/pages/checkout.css";
import { useContext, useState } from "react";
import Link from "next/link";
import {
  FaArrowRight,
  FaCircleCheck,
  FaCircleInfo,
  FaMinus,
  FaPlus,
  FaRotateRight,
} from "react-icons/fa6";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import useRollingNumber from "@/hooks/client/useRollingNumber";
import CreditCoin from "@/components/credits/CreditCoin";
import { formatMoney, formatWorth } from "@/components/orders/orderHelpers";
import {
  cleanCredits,
  creditsText,
  formatCredits,
} from "@/utils/credits";

const QUICK_PICKS = [25, 50, 75];

const buttonStep = (max) => (max >= 500 ? 10 : max >= 50 ? 5 : 1);

function AmountPicker({ plan, onPick, c, locale }) {
  const { maxCredits: max, used } = plan;
  // what is being typed; the plan is already clamped, so it takes over on blur
  const [draft, setDraft] = useState(null);
  const value = useRollingNumber(plan.value, 350);

  // reaching the top means "as many as possible", which follows the cart
  const pick = (amount) => onPick(amount >= max ? null : Math.max(0, amount));
  const quick = (percent) => Math.floor((max * percent) / 100);

  const note = plan.coversAll
    ? { Icon: FaCircleCheck, tone: "is-good", text: c.noteAll }
    : used === 0
      ? { Icon: FaCircleInfo, text: c.noteZero }
      : plan.capPercent < 100 && used === max && plan.cappedByShop
        ? { Icon: FaCircleInfo, text: c.noteCap(plan.capPercent, formatMoney(plan.maxValue, locale)) }
        : plan.left === 0
          ? { Icon: FaCircleInfo, text: c.noteEmptied }
          : { Icon: FaCircleInfo, text: c.noteLeft(creditsText(plan.left, locale)) };

  return (
    <div className="cpay-picker">
      <div className="cpay-convert">
        <div className="cpay-box">
          <label htmlFor="cpay-amount">{c.use}</label>
          <div className="cpay-amount">
            <button
              type="button"
              aria-label={c.less}
              disabled={used <= 0}
              onClick={() => pick(used - buttonStep(max))}
            >
              <FaMinus />
            </button>
            <input
              id="cpay-amount"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={draft ?? String(used)}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                const text = cleanCredits(e.target.value);
                setDraft(text);
                pick(Number(text) || 0);
              }}
              onBlur={() => setDraft(null)}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            />
            <button
              type="button"
              aria-label={c.more}
              disabled={used >= max}
              onClick={() => pick(used + buttonStep(max))}
            >
              <FaPlus />
            </button>
          </div>
        </div>

        <span className="cpay-arrow" aria-hidden="true">
          <FaArrowRight />
        </span>

        <div className="cpay-box is-value">
          <span>{c.off}</span>
          <strong>{formatMoney(value, locale)}</strong>
        </div>
      </div>

      <input
        type="range"
        className="crange"
        aria-label={c.slider}
        aria-valuetext={`${creditsText(used, locale)}, ${formatMoney(plan.value, locale)}`}
        min={0}
        max={max}
        step={1}
        value={used}
        style={{ "--p": max > 0 ? used / max : 0 }}
        onChange={(e) => pick(Number(e.target.value))}
      />

      <div className="cpay-foot">
        <div className="cpay-chips">
          {QUICK_PICKS.map((percent) => (
            <button
              key={percent}
              type="button"
              aria-pressed={used > 0 && used < max && used === quick(percent)}
              onClick={() => pick(quick(percent))}
            >
              {percent}%
            </button>
          ))}
          <button type="button" aria-pressed={used > 0 && used === max} onClick={() => onPick(null)}>
            {c.max} <b>{formatCredits(max)}</b>
          </button>
        </div>
        <p className={`cpay-note ${note.tone || ""}`} role="status">
          <note.Icon aria-hidden="true" />
          <span key={note.text}>{note.text}</span>
        </p>
      </div>
    </div>
  );
}

/**
 * "Pay with your credits" on the payment step: a switch, then how many to use.
 * `credits` comes from useCheckoutCredits.
 */
export default function CreditsPay({ credits }) {
  const { locale } = useContext(mainContext);
  const t = useTranslate();
  const c = t.credits.pay;
  const { status, plan, settings, balance, enabled } = credits;
  const ready = status === "ready";
  const have = creditsText(balance, locale);

  const line = {
    ready: () => c.have(have, formatWorth(balance, settings, locale)),
    loading: () => c.loading,
    empty: () => c.empty,
    paused: () => c.paused(have),
    failed: () => c.failed,
  }[status]();

  const Head = ready ? "label" : "div";

  return (
    <section
      className={`cpay is-${status} ${enabled ? "is-on" : ""}`}
      aria-label={c.title}
      aria-busy={status === "loading"}
    >
      <Head className="cpay-head">
        <CreditCoin size={58} />
        <span className="cpay-text">
          <strong>{c.title}</strong>
          <span>{line}</span>
        </span>
        {ready && (
          <input
            type="checkbox"
            role="switch"
            className="cpay-switch"
            checked={enabled}
            onChange={(e) => credits.toggle(e.target.checked)}
            aria-label={c.title}
          />
        )}
        {status === "empty" && (
          <Link href="/games" className="cpay-action">
            {c.emptyCta}
          </Link>
        )}
        {status === "failed" && (
          <button
            type="button"
            className="cpay-action"
            onClick={() => credits.refresh().catch(() => {})}
          >
            <FaRotateRight /> {c.retry}
          </button>
        )}
      </Head>

      {ready && (
        <div className="cpay-fold" inert={!enabled}>
          <AmountPicker plan={plan} onPick={credits.setAmount} c={c} locale={locale} />
        </div>
      )}
    </section>
  );
}

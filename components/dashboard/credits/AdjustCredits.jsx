"use client";
import { useContext, useId, useState } from "react";
import { FaArrowRight, FaMinus, FaPlus } from "react-icons/fa6";
import { mainContext } from "@/Contexts/mainContext";
import { useNotification } from "@/Contexts/NotificationContext";
import useTranslate from "@/Contexts/useTranslation";
import { adjustUserCredits } from "@/services/credits/credits.service";
import {
  cleanCredits,
  creditsText,
  formatCredits,
  getApiMessage,
  wholeCredits,
} from "@/utils/credits";

const QUICK_AMOUNTS = [10, 50, 100, 500];
// the API's own limits
const REASON_MIN = 3;
const REASON_MAX = 300;

/**
 * Add or remove credits by hand, with a reason (the customer sees it too).
 * `onAdjusted(balance)` gets the new balance; `onReload()` asks for a fresh history.
 */
export default function AdjustCredits({ userId, name, balance, onAdjusted, onReload }) {
  const { locale } = useContext(mainContext);
  const c = useTranslate().dashboard.credits.adjust;
  const { addNotification } = useNotification();
  const id = useId();
  const [removing, setRemoving] = useState(false);
  const [text, setText] = useState("");
  const [reason, setReason] = useState("");
  const [checked, setChecked] = useState(false); // problems show after the first try
  const [saving, setSaving] = useState(false);

  const amount = wholeCredits(text);
  const amountProblem =
    amount <= 0
      ? c.amountMissing
      : removing && amount > balance
        ? c.tooMany(creditsText(balance, locale))
        : null;
  const reasonProblem = reason.trim().length < REASON_MIN ? c.reasonMissing : null;
  // taking more than they have is worth saying at once
  const showAmountProblem = amountProblem && (checked || amount > 0);
  const showReasonProblem = reasonProblem && checked;
  const after = removing ? balance - amount : balance + amount;

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setChecked(true);
    if (amountProblem || reasonProblem) return;
    setSaving(true);
    try {
      const res = await adjustUserCredits(userId, {
        amount: removing ? -amount : amount,
        reason: reason.trim(),
      });
      onAdjusted(res.balance);
      addNotification({
        type: "success",
        message: (removing ? c.removed : c.added)(creditsText(amount, locale), name),
      });
      setText("");
      setReason("");
      setChecked(false);
    } catch (err) {
      console.error("Failed to change the balance:", err);
      addNotification({
        type: "error",
        // no answer at all: it may have gone through, so don't invite a second go
        message: err?.response ? getApiMessage(err) || c.failed : c.unsure,
      });
    } finally {
      setSaving(false);
      onReload();
    }
  };

  return (
    <form className={`dcr-adjust ${removing ? "is-removing" : ""}`} onSubmit={submit} noValidate>
      <div className="dcr-mode" role="group" aria-label={c.title}>
        <button type="button" aria-pressed={!removing} onClick={() => setRemoving(false)}>
          <FaPlus aria-hidden="true" /> {c.add}
        </button>
        <button type="button" aria-pressed={removing} onClick={() => setRemoving(true)}>
          <FaMinus aria-hidden="true" /> {c.remove}
        </button>
      </div>

      <div className="dcr-field">
        <label htmlFor={`${id}-amount`}>{c.amount}</label>
        <div className="dcr-amount">
          <input
            id={`${id}-amount`}
            className={showAmountProblem ? "is-wrong" : ""}
            inputMode="numeric"
            autoComplete="off"
            placeholder="0"
            value={text}
            aria-invalid={Boolean(showAmountProblem)}
            aria-describedby={`${id}-amount-note`}
            onChange={(e) => setText(cleanCredits(e.target.value))}
            onBlur={() => setText((typed) => typed.replace(".", ""))}
          />
          <div className="dcr-quick">
            {QUICK_AMOUNTS.map((quick) => (
              <button
                key={quick}
                type="button"
                aria-pressed={amount === quick}
                onClick={() => setText(String(quick))}
              >
                {quick}
              </button>
            ))}
          </div>
        </div>
        <p id={`${id}-amount-note`} className={showAmountProblem ? "is-wrong" : ""}>
          {showAmountProblem
            ? amountProblem
            : amount > 0 && (
                <>
                  {c.newBalance} <b>{formatCredits(balance)}</b>
                  <FaArrowRight className="dcr-to" aria-hidden="true" />
                  <b>{formatCredits(after)}</b>
                </>
              )}
        </p>
      </div>

      <div className="dcr-field">
        <label htmlFor={`${id}-reason`}>{c.reason}</label>
        <input
          id={`${id}-reason`}
          className={showReasonProblem ? "is-wrong" : ""}
          autoComplete="off"
          maxLength={REASON_MAX}
          placeholder={removing ? c.reasonExampleRemove : c.reasonExampleAdd}
          value={reason}
          aria-invalid={Boolean(showReasonProblem)}
          aria-describedby={`${id}-reason-note`}
          onChange={(e) => setReason(e.target.value)}
        />
        <p id={`${id}-reason-note`} className={showReasonProblem ? "is-wrong" : ""}>
          {showReasonProblem ? reasonProblem : c.reasonNote}
        </p>
      </div>

      <button type="submit" className="dcr-btn is-main" disabled={saving}>
        {saving
          ? c.saving
          : (removing ? c.submitRemove : c.submitAdd)(amount > 0 ? creditsText(amount, locale) : "")}
      </button>
    </form>
  );
}

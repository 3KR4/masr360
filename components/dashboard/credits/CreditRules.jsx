"use client";
import { useContext, useState } from "react";
import { FaArrowRotateRight, FaCircleInfo, FaTriangleExclamation } from "react-icons/fa6";
import CreditCoin from "@/components/credits/CreditCoin";
import { mainContext } from "@/Contexts/mainContext";
import { useNotification } from "@/Contexts/NotificationContext";
import useTranslate from "@/Contexts/useTranslation";
import useCreditSettings from "@/hooks/client/useCreditSettings";
import { updateCreditSettings } from "@/services/credits/credits.service";
import { formatDate, formatMoney } from "@/components/orders/orderHelpers";
import {
  cleanAmount,
  creditsText,
  creditsToMoney,
  getApiMessage,
  getRedeemPlan,
} from "@/utils/credits";

const EXAMPLE_ORDER = 1000;
const EXAMPLE_CREDITS = 100;
const PLENTY = 1e9;

// how wide the big number is, in digits (a dot takes less room)
const digitsOf = (text) => text.length - (text.includes(".") ? 0.6 : 0) || 1;

/** How an example order would be paid by someone with more than enough credits. */
function Example({ settings }) {
  const { locale } = useContext(mainContext);
  const c = useTranslate().dashboard.credits.rules;
  const plan = getRedeemPlan({ balance: PLENTY, total: EXAMPLE_ORDER, settings });

  return (
    <div className="dcr-example">
      <h3>{c.example(formatMoney(EXAMPLE_ORDER, locale))}</h3>
      <div className="dcr-split" style={{ "--credits": `${plan.capPercent}%` }} aria-hidden="true">
        <span />
      </div>
      <dl>
        <div className="is-credits">
          <dt>{c.withCredits}</dt>
          <dd>
            <strong>{formatMoney(plan.value, locale)}</strong>
            {plan.used > 0 && <small>{creditsText(plan.used, locale)}</small>}
          </dd>
        </div>
        <div>
          <dt>{c.onDelivery}</dt>
          <dd>
            <strong>{formatMoney(plan.due, locale)}</strong>
          </dd>
        </div>
      </dl>
    </div>
  );
}

function RulesForm({ saved, onSaved }) {
  const { locale } = useContext(mainContext);
  const c = useTranslate().dashboard.credits.rules;
  const { addNotification } = useNotification();
  // only the fields that were touched, as typed; the rest follow what is saved
  const [draft, setDraft] = useState({});
  const [saving, setSaving] = useState(false);

  const rateText = draft.rate ?? String(saved.egpPerCredit);
  const capText = draft.cap ?? String(saved.maxRedeemPercent);
  const rate = Number(rateText);
  const cap = Number(capText);
  const rateOk = rate > 0;
  const capOk = capText !== "" && cap <= 100;

  const changes = {
    ...(rate !== saved.egpPerCredit && { egpPerCredit: rate }),
    ...(cap !== saved.maxRedeemPercent && { maxRedeemPercent: cap }),
  };
  const isChanged = Object.keys(changes).length > 0;
  const next = {
    egpPerCredit: rateOk ? rate : saved.egpPerCredit,
    maxRedeemPercent: capOk ? cap : saved.maxRedeemPercent,
  };

  const save = async (e) => {
    e.preventDefault();
    if (!isChanged || !rateOk || !capOk || saving) return;
    setSaving(true);
    try {
      onSaved(await updateCreditSettings(changes));
      setDraft({});
      addNotification({ type: "success", message: c.saved });
    } catch (err) {
      console.error("Failed to save the credit rules:", err);
      addNotification({ type: "error", message: getApiMessage(err) || c.saveFailed });
    } finally {
      setSaving(false);
    }
  };

  const worth = (settings) => formatMoney(creditsToMoney(EXAMPLE_CREDITS, settings), locale);

  return (
    <form onSubmit={save} noValidate>
      <div className="dcr-fields">
        <div className="dcr-field">
          <label htmlFor="credit-rate">{c.rate}</label>
          <label
            htmlFor="credit-rate"
            className={`dcr-number ${rateOk ? "" : "is-wrong"}`}
            style={{ "--digits": digitsOf(rateText) }}
          >
            <input
              id="credit-rate"
              inputMode="decimal"
              autoComplete="off"
              value={rateText}
              aria-invalid={!rateOk}
              aria-describedby="credit-rate-note"
              onFocus={(e) => e.target.select()}
              onChange={(e) => setDraft((prev) => ({ ...prev, rate: cleanAmount(e.target.value) }))}
            />
            <span>{c.currency}</span>
          </label>
          <p id="credit-rate-note" className={rateOk ? "" : "is-wrong"}>
            {rateOk ? c.rateNote(creditsText(EXAMPLE_CREDITS, locale), worth(next)) : c.rateInvalid}
          </p>
        </div>

        <div className="dcr-field">
          <label htmlFor="credit-cap">{c.cap}</label>
          <label
            htmlFor="credit-cap"
            className={`dcr-number ${capOk ? "" : "is-wrong"}`}
            style={{ "--digits": digitsOf(capText) }}
          >
            <input
              id="credit-cap"
              inputMode="decimal"
              autoComplete="off"
              value={capText}
              aria-invalid={!capOk}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setDraft((prev) => ({ ...prev, cap: cleanAmount(e.target.value) }))}
            />
            <span>{c.capUnit}</span>
          </label>
          {capOk ? (
            <input
              type="range"
              className="crange"
              aria-label={c.cap}
              aria-valuetext={`${cap}%`}
              min={0}
              max={100}
              step={5}
              value={cap}
              style={{ "--p": cap / 100 }}
              onChange={(e) => setDraft((prev) => ({ ...prev, cap: e.target.value }))}
            />
          ) : (
            <p className="is-wrong">{c.capInvalid}</p>
          )}
        </div>

        <Example settings={next} />
      </div>

      <div className="dcr-foot">
        <div className="dcr-notes" role="status">
          {next.maxRedeemPercent === 0 && (
            <p className="is-warning">
              <FaTriangleExclamation aria-hidden="true" /> {c.off}
            </p>
          )}
          {next.egpPerCredit !== saved.egpPerCredit && (
            <p className="is-warning">
              <FaTriangleExclamation aria-hidden="true" />
              {c.rateChange(creditsText(EXAMPLE_CREDITS, locale), worth(saved), worth(next))}
            </p>
          )}
          <p>
            <FaCircleInfo aria-hidden="true" /> {c.newOrdersOnly}
          </p>
        </div>
        <div className="dcr-actions">
          {Object.keys(draft).length > 0 && (
            <button
              type="button"
              className="dcr-btn"
              disabled={saving}
              onClick={() => setDraft({})}
            >
              {c.undo}
            </button>
          )}
          <button
            type="submit"
            className="dcr-btn is-main"
            disabled={!isChanged || !rateOk || !capOk || saving}
          >
            {saving ? c.saving : c.save}
          </button>
        </div>
      </div>
    </form>
  );
}

/** What a credit is worth and how much of an order credits may pay. */
export default function CreditRules() {
  const { locale } = useContext(mainContext);
  const c = useTranslate().dashboard.credits.rules;
  const { settings, failed, refresh, apply } = useCreditSettings();

  return (
    <section className="dcr-card dcr-rules" aria-busy={!settings && !failed}>
      <div className="dcr-title">
        <CreditCoin size={46} />
        <div>
          <h2>{c.title}</h2>
          <p>{settings?.updatedAt ? c.updated(formatDate(settings.updatedAt, locale)) : c.text}</p>
        </div>
      </div>

      {settings ? (
        <RulesForm saved={settings} onSaved={apply} />
      ) : failed ? (
        <div className="dcr-state" role="alert">
          <p>{c.failed}</p>
          <button type="button" className="dcr-btn" onClick={() => refresh().catch(() => {})}>
            <FaArrowRotateRight aria-hidden="true" /> {c.retry}
          </button>
        </div>
      ) : (
        <div className="dcr-fields is-loading" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      )}
    </section>
  );
}

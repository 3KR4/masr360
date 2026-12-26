"use client";
import "@/styles/components/credits-history.css";
import { useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  FaArrowRotateRight,
  FaBagShopping,
  FaGift,
  FaLightbulb,
  FaRotateLeft,
  FaSliders,
  FaTrophy,
} from "react-icons/fa6";
import CoinIcon from "@/components/credits/CoinIcon";
import Host from "@/components/cast/Host";
import Pagination from "@/components/settings/Pagination";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import useGameTitles from "@/hooks/client/useGameTitles";
import { getMyTransactions, getUserTransactions } from "@/services/credits/credits.service";
import { shortOrderId } from "@/components/orders/orderHelpers";
import {
  TRANSACTION_TYPES,
  creditsText,
  formatCredits,
  getTransactionRefs,
  wholeCredits,
} from "@/utils/credits";

const PAGE_SIZE = 10;

const ICONS = {
  game_reward: FaTrophy,
  order_redeem: FaBagShopping,
  order_refund: FaRotateLeft,
  hint_spend: FaLightbulb,
  landing_import: FaGift,
  admin_adjust: FaSliders,
};

const getTypeLabel = ({ type, amount }, types) => {
  if (type === "admin_adjust") return amount < 0 ? types.admin_removed : types.admin_added;
  return types[type] || types.other;
};

/** A day as its heading shows it: a calendar page, then "Today" or the weekday. */
const getDay = (value, locale, h) => {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const read = (options) =>
    date.toLocaleDateString(locale === "AR" ? "ar-EG" : "en-US", options);

  const isToday = date.toDateString() === today.toDateString();
  const isYesterday = date.toDateString() === yesterday.toDateString();
  const weekday = read({ weekday: "long" });
  const nearby = isToday ? h.today : isYesterday ? h.yesterday : null;
  const isPastYear = date.getFullYear() !== today.getFullYear();
  return {
    isToday,
    month: read({ month: "short" }),
    number: read({ day: "numeric" }),
    title: nearby || weekday,
    detail: nearby ? weekday : isPastYear ? read({ year: "numeric" }) : null,
  };
};

const formatTime = (value, locale) =>
  new Date(value).toLocaleTimeString(locale === "AR" ? "ar-EG" : "en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

/** Rows are newest first: cut them into days, in the same order. */
const groupByDay = (rows) =>
  rows.reduce((days, row) => {
    const key = new Date(row.createdAt).toDateString();
    const last = days[days.length - 1];
    if (last?.key === key) last.rows.push(row);
    else days.push({ key, rows: [row] });
    return days;
  }, []);

/** What a row changed, as the balances around it show it, so the list always adds up. */
const getChange = ({ amount, balanceAfter }) =>
  Number.isFinite(balanceAfter)
    ? wholeCredits(balanceAfter) - wholeCredits(balanceAfter - amount)
    : wholeCredits(amount);

function Row({ row, gameTitle, forAdmin }) {
  const { locale } = useContext(mainContext);
  const h = useTranslate().credits.history;
  const Icon = ICONS[row.type] || CoinIcon;
  const { orderId, gameId } = getTransactionRefs(row);
  const { reason, byUsername } = row.meta || {};

  return (
    <li className={`chist-row ${row.amount < 0 ? "is-minus" : "is-plus"}`}>
      <span className="chist-icon">
        <Icon aria-hidden="true" />
      </span>
      <div className="chist-what">
        <strong>{getTypeLabel(row, h.types)}</strong>
        <p>
          {orderId && (
            <Link href={`${forAdmin ? "/dashboard" : ""}/orders?order=${orderId}`}>
              {h.order(shortOrderId(orderId))}
            </Link>
          )}
          {gameTitle && (
            <Link href={`/games/preview/${gameId}`} target={forAdmin ? "_blank" : undefined}>
              {gameTitle}
            </Link>
          )}
          {reason && <span dir="auto">{reason}</span>}
          {forAdmin && byUsername && <span>{h.by(byUsername)}</span>}
          <time dateTime={row.createdAt}>{formatTime(row.createdAt, locale)}</time>
        </p>
      </div>
      <div className="chist-amount">
        <strong>
          <bdi dir="ltr">
            {row.amount < 0 ? "−" : "+"}
            {formatCredits(Math.abs(getChange(row)))}
          </bdi>
          <CoinIcon />
        </strong>
        <span>{h.after(formatCredits(row.balanceAfter))}</span>
      </div>
    </li>
  );
}

/**
 * Every change to a credit balance, newest first, with a filter per kind.
 * Without `userId` it is the signed-in user's own; with one it is that user's
 * (admins only). Change `reloadKey` to read it again; `onLoaded(history)` gets
 * each answer, balance included, and `onFailed(err)` each error (pass stable
 * functions).
 */
export default function CreditsHistory({ userId = null, reloadKey = 0, onLoaded, onFailed }) {
  const { locale, screenSize } = useContext(mainContext);
  const h = useTranslate().credits.history;
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState({ key: null, history: null });
  const topRef = useRef(null);

  const key = [userId, type, page, reloadKey, attempt].join("|");
  const loading = answer.key !== key;
  const { history } = answer;
  const rows = history?.transactions || [];
  const getGameTitle = useGameTitles(
    rows.map((row) => getTransactionRefs(row).gameId),
    locale,
  );

  useEffect(() => {
    let alive = true;
    const query = { type, page, limit: PAGE_SIZE };
    (userId ? getUserTransactions(userId, query) : getMyTransactions(query)).then(
      (next) => {
        if (!alive) return;
        setAnswer({ key, history: next });
        onLoaded?.(next);
      },
      (err) => {
        console.error("Failed to load the credit history:", err);
        if (!alive) return;
        setAnswer({ key, history: null });
        onFailed?.(err);
      },
    );
    return () => {
      alive = false;
    };
  }, [key, userId, type, page, onLoaded, onFailed]);

  const pickType = (next) => {
    setType(next);
    setPage(1);
  };

  const goToPage = ({ selected }) => {
    setPage(selected + 1);
    const top = topRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) topRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const renderList = () => {
    if (loading && !history) {
      return (
        <div className="chist-skeleton" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} />
          ))}
        </div>
      );
    }

    if (!history) {
      return (
        <div className="chist-state" role="alert">
          <p>{h.failed}</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)}>
            <FaArrowRotateRight aria-hidden="true" /> {h.retry}
          </button>
        </div>
      );
    }

    if (rows.length === 0) {
      if (type || userId) {
        return (
          <div className="chist-state">
            <p>{type ? h.emptyFilter : h.emptyUser}</p>
          </div>
        );
      }
      return (
        <div className="chist-state is-empty">
          <Host spot="noCredits" />
          <h3>{h.emptyTitle}</h3>
          <p>{h.emptyText}</p>
          <Link href="/games" className="main-button">
            <FaTrophy aria-hidden="true" /> {h.emptyCta}
          </Link>
        </div>
      );
    }

    return groupByDay(rows).map(({ key: dayKey, rows: dayRows }) => {
      const day = getDay(dayRows[0].createdAt, locale, h);
      return (
        <section key={dayKey} className={`chist-day ${day.isToday ? "is-today" : ""}`}>
          <h3>
            <span className="chist-date">
              <small>{day.month}</small>
              {day.number}
            </span>
            <span>
              {day.title}
              {day.detail && <small>{day.detail}</small>}
            </span>
          </h3>
          <ul>
            {dayRows.map((row) => (
              <Row
                key={row._id}
                row={row}
                forAdmin={Boolean(userId)}
                gameTitle={getGameTitle(getTransactionRefs(row).gameId)}
              />
            ))}
          </ul>
        </section>
      );
    });
  };

  // nothing at all to filter: leave the filters out
  const showFilters = Boolean(type) || loading || rows.length > 0;

  return (
    <section className="chist" ref={topRef} aria-busy={loading}>
      <div className="chist-head">
        <h2>{h.title}</h2>
        {history?.total > 0 && <span className="chist-count">{formatCredits(history.total)}</span>}
      </div>

      {showFilters && (
        <div className="chist-filters" role="group" aria-label={h.title}>
          {["", ...TRANSACTION_TYPES].map((key) => (
            <button
              key={key || "all"}
              type="button"
              aria-pressed={type === key}
              onClick={() => pickType(key)}
            >
              {key ? h.filters[key] : h.all}
            </button>
          ))}
        </div>
      )}

      <div className={`chist-list ${loading && history ? "is-loading" : ""}`}>{renderList()}</div>

      {history && history.totalPages > 1 && (
        <Pagination
          pageCount={history.totalPages}
          screenSize={screenSize}
          onPageChange={goToPage}
          forcePage={Math.min(page, history.totalPages) - 1}
        />
      )}
      {/* read out the new balance to screen readers when it changes */}
      {history && (
        <p className="chist-sr" role="status">
          {h.after(creditsText(history.balance, locale))}
        </p>
      )}
    </section>
  );
}

"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FaArrowRotateRight, FaMagnifyingGlass, FaXmark } from "react-icons/fa6";
import CoinIcon from "@/components/credits/CoinIcon";
import useTranslate from "@/Contexts/useTranslation";
import { searchUsers } from "@/services/users/users.service";
import { formatCredits } from "@/utils/credits";

const TYPING_PAUSE = 350;

export const initialOf = (name) => (String(name || "?").trim()[0] || "?").toUpperCase();

/**
 * Every account, searchable by username, with its balance: a grid of cards, or
 * a narrow column beside the customer that is open (`openId`).
 */
export default function CustomerList({ openId, balances, onOpen }) {
  const c = useTranslate().dashboard.credits.customers;
  const [text, setText] = useState("");
  const [request, setRequest] = useState({ search: "", page: 1, attempt: 0 });
  const [answer, setAnswer] = useState({ to: null, users: [], hasMore: false, failed: false });
  const loading = answer.to !== request;
  const { users, hasMore, failed } = answer;
  const rowsRef = useRef(null);
  const lastOpenId = useRef(openId);

  // keep the place: the open customer stays in sight in the narrow column, and
  // closing them goes back to their card
  useLayoutEffect(() => {
    const id = openId || lastOpenId.current;
    lastOpenId.current = openId;
    const rows = rowsRef.current;
    const row = id && rows?.querySelector(`[data-user="${id}"]`);
    if (!row) return;
    if (!openId) {
      row.focus();
      return;
    }
    const top = row.offsetTop - rows.offsetTop;
    const outOfSight =
      top < rows.scrollTop || top + row.offsetHeight > rows.scrollTop + rows.clientHeight;
    if (outOfSight) rows.scrollTop = top - (rows.clientHeight - row.offsetHeight) / 2;
  }, [openId]);

  useEffect(() => {
    const search = text.trim();
    const timer = setTimeout(
      () =>
        setRequest((prev) => (prev.search === search ? prev : { search, page: 1, attempt: 0 })),
      TYPING_PAUSE,
    );
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    let alive = true;
    searchUsers(request).then(
      (res) => {
        if (!alive) return;
        setAnswer((prev) => {
          if (request.page === 1) return { to: request, failed: false, ...res };
          const known = new Set(prev.users.map((user) => user._id));
          return {
            to: request,
            failed: false,
            hasMore: res.hasMore,
            users: [...prev.users, ...res.users.filter((user) => !known.has(user._id))],
          };
        });
      },
      (err) => {
        console.error("Failed to load the customers:", err);
        if (!alive) return;
        setAnswer((prev) => ({
          ...prev,
          to: request,
          failed: true,
          users: request.page === 1 ? [] : prev.users,
        }));
      },
    );
    return () => {
      alive = false;
    };
  }, [request]);

  const retry = () => setRequest((prev) => ({ ...prev, attempt: prev.attempt + 1 }));
  const more = () => setRequest((prev) => ({ ...prev, page: prev.page + 1 }));

  return (
    <section className="dcr-card dcr-list" aria-label={c.title} aria-busy={loading}>
      <div className="dcr-list-head">
        <div>
          <h2>{c.title}</h2>
          {!openId && <p>{c.hint}</p>}
        </div>
        <div className="dcr-search">
          <FaMagnifyingGlass aria-hidden="true" />
          <input
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={c.search}
            aria-label={c.search}
          />
          {text && (
            <button type="button" onClick={() => setText("")} aria-label={c.clear}>
              <FaXmark />
            </button>
          )}
        </div>
      </div>

      {users.length > 0 && (
        <ul ref={rowsRef} className={loading && request.page === 1 ? "is-loading" : ""}>
          {users.map((user) => {
            const balance = balances[user._id] ?? user.creditsBalance;
            return (
              <li key={user._id}>
                <button
                  type="button"
                  className="dcr-row"
                  data-user={user._id}
                  aria-current={user._id === openId || undefined}
                  onClick={() => onOpen(user)}
                >
                  <span className="dcr-avatar" aria-hidden="true">
                    {initialOf(user.username)}
                  </span>
                  <span className="dcr-who">
                    <strong dir="auto">{user.username}</strong>
                    <small dir="auto">{user.email}</small>
                  </span>
                  {Number.isFinite(balance) && (
                    <span className={`dcr-chip ${balance > 0 ? "" : "is-empty"}`}>
                      <CoinIcon /> {formatCredits(balance)}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {loading && (users.length === 0 || request.page > 1) ? (
        <div className="dcr-skeleton" aria-hidden="true">
          {Array.from({ length: users.length === 0 ? 12 : 3 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
      ) : failed ? (
        <div className="dcr-state" role="alert">
          <p>{c.failed}</p>
          <button type="button" className="dcr-btn" onClick={retry}>
            <FaArrowRotateRight aria-hidden="true" /> {c.retry}
          </button>
        </div>
      ) : users.length === 0 ? (
        <div className="dcr-state">
          <p>{c.none}</p>
        </div>
      ) : hasMore ? (
        <button type="button" className="dcr-btn dcr-more" onClick={more}>
          {c.more}
        </button>
      ) : null}
    </section>
  );
}

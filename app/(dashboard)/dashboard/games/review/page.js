"use client";

import React, { useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import {
  FaCheck,
  FaXmark,
  FaHourglassHalf,
  FaRotateLeft,
  FaRotateRight,
  FaTriangleExclamation,
  FaRegClock,
  FaGamepad,
} from "react-icons/fa6";
import CoinIcon from "@/components/credits/CoinIcon";
import useTranslate from "@/Contexts/useTranslation";
import { mainContext } from "@/Contexts/mainContext";
import { getTryKey, getTryLabel } from "@/utils/gameTries";
import { useNotification } from "@/Contexts/NotificationContext";
import { getPhotoReviews, reviewPhotoStage } from "@/services/userGames/userGames.service";
import Pagination from "@/components/settings/Pagination";
import "@/styles/dashboard/games-review.css";
import { formatCredits } from "@/utils/credits";

const STATUS_ICONS = {
  pending_review: <FaHourglassHalf />,
  correct: <FaCheck />,
  failed: <FaXmark />,
  "in progress": <FaRotateLeft />,
};

// Filter buttons → backend `status` query (GET /userGames/reviews?status=).
// "all" sends no status.
const FILTERS = ["pending_review", "all", "correct", "in progress", "failed"];
const LIMIT = 10;

const getId = (value) => (value && typeof value === "object" ? value._id || value.id : value);
const getPhotoUrl = (value) =>
  value && typeof value === "object" ? value.url || value.secure_url || "" : value || "";
const initialOf = (name) => (String(name || "?").trim()[0] || "?").toUpperCase();

export default function GamePhotoReviewPage() {
  const t = useTranslate();
  const r = t.dashboard.gameReview;
  const { addNotification } = useNotification();
  const { locale, screenSize } = useContext(mainContext);
  const [filter, setFilter] = useState("pending_review");

  // Page is remembered per filter, so switching status always starts at page 1
  // without a stale extra fetch.
  const [pageState, setPageState] = useState({ filter, page: 1 });
  const page = pageState.filter === filter ? pageState.page : 1;
  const setPage = useCallback(
    (next) =>
      setPageState((prev) => {
        const current = prev.filter === filter ? prev.page : 1;
        return { filter, page: typeof next === "function" ? next(current) : next };
      }),
    [filter],
  );
  const [items, setItems] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviewing, setReviewing] = useState(null); // `${userGame}-${index}-${approved}`

  // Counter on each filter button (limit=1: we only need `total`).
  const fetchCounts = useCallback(async () => {
    const results = await Promise.allSettled(
      FILTERS.map((key) =>
        getPhotoReviews({ status: key === "all" ? undefined : key, page: 1, limit: 1 }),
      ),
    );
    const next = {};
    results.forEach((res, i) => {
      next[FILTERS[i]] = res.status === "fulfilled" ? res.value.total : null;
    });
    setCounts(next);
  }, []);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getPhotoReviews({
        status: filter === "all" ? undefined : filter,
        page,
        limit: LIMIT,
      });
      // The page we were on emptied out (e.g. its last photo was reviewed) → step back.
      if (!res.data.length && page > 1) {
        setPage((p) => Math.max(1, p - 1));
        return;
      }
      setItems(res.data);
      setTotalPages(res.totalPages);
    } catch (err) {
      setItems([]);
      setTotalPages(0);
      setError(err?.response?.data?.message || r.loadFailed);
    } finally {
      setLoading(false);
    }
  }, [filter, page, setPage, r.loadFailed]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  useEffect(() => {
    fetchCounts();
  }, [fetchCounts]);

  const refreshAll = () => {
    fetchReviews();
    fetchCounts();
  };

  const handleReview = async (item, approved) => {
    const userGameId = getId(item.userGame);
    const stageIndex = item.stage?.index;
    setReviewing(`${userGameId}-${stageIndex}-${approved}`);
    try {
      const res = await reviewPhotoStage(userGameId, stageIndex, approved);
      addNotification({
        type: "success",
        message: res?.message || (approved ? r.approvedMsg : r.rejectedMsg),
      });
      await Promise.all([fetchReviews(), fetchCounts()]);
    } catch (err) {
      addNotification({
        type: "warning",
        message: err?.response?.data?.message || "Something went wrong",
      });
    } finally {
      setReviewing(null);
    }
  };

  const statusLabel = (status) => r.statuses?.[status] || status;

  const formatDate = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString(locale === "AR" ? "ar-EG" : "en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="body game-review-page">
      {/* Status filters — same look as the orders page */}
      <div className="review-toolbar">
        <div className="review-filters" role="tablist">
          {FILTERS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              className={`review-filter ${filter === key ? "is-active" : ""}`}
              onClick={() => setFilter(key)}
            >
              {r.filters?.[key] || statusLabel(key)}
              <span className="review-filter__count">{counts[key] ?? "–"}</span>
            </button>
          ))}
        </div>
        <button type="button" className="refresh-btn" onClick={refreshAll} disabled={loading} title={r.refresh}>
          <FaRotateRight className={loading ? "spin" : ""} /> {r.refresh}
        </button>
      </div>

      {error ? (
        <div className="review-empty review-error">
          <FaTriangleExclamation /> {error}
        </div>
      ) : loading && !items.length ? (
        <div className="review-grid">
          {[0, 1, 2, 3].map((i) => (
            <div className="review-card skeleton" key={i}>
              <div className="sk-line w40" />
              <div className="sk-line w70" />
              <div className="sk-photos">
                <div />
                <div />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="review-empty">
          <span className="empty-icon">
            <FaCheck />
          </span>
          {filter === "pending_review" ? r.emptyPending : r.empty}
        </div>
      ) : (
        <div className={`review-grid ${loading ? "is-refreshing" : ""}`}>
          {items.map((item) => {
            const userGameId = getId(item.userGame);
            const stageIndex = item.stage?.index;
            const isPending = item.status === "pending_review";
            const canReview = isPending && !item.gameDeleted;
            const submittedUrl = getPhotoUrl(item.submittedAnswer);
            const referenceUrl = getPhotoUrl(item.stage?.refrenceImg);
            const player = item.user || null;
            const playerName = player?.username || player?.email || r.unknownPlayer;
            const gameId = getId(item.game);
            const keyBase = `${userGameId}-${stageIndex}`;
            const stageName =
              item.stage?.label ||
              `${t.dashboard.forms.stage} ${Number.isFinite(Number(stageIndex)) ? Number(stageIndex) + 1 : ""}`;

            return (
              <article
                className={`review-card status-${String(item.status).replace(" ", "-")} ${
                  item.gameDeleted ? "is-deleted" : ""
                }`}
                key={keyBase}
              >
                <div className="card-top">
                  <div className="player">
                    <span className="avatar">{initialOf(playerName)}</span>
                    <div className="player-copy">
                      <strong title={playerName}>{playerName}</strong>
                      <small title={player?.email || ""}>
                        {[player?.username ? player?.email : null, player?.phoneNumber]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </small>
                    </div>
                  </div>
                  <div className="top-end">
                    <div className="dates">
                      {item.submittedAt ? (
                        <span>
                          <FaRegClock /> {r.submittedAt}: {formatDate(item.submittedAt)}
                        </span>
                      ) : null}
                      {item.reviewedAt ? (
                        <span>
                          <FaCheck /> {r.reviewedAt}: {formatDate(item.reviewedAt)}
                        </span>
                      ) : null}
                    </div>
                    <span className={`status-pill ${item.status}`}>
                      {STATUS_ICONS[item.status]} {statusLabel(item.status)}
                    </span>
                  </div>
                </div>

                <div className="card-mid">
                  <div className="card-info">
                    <div className="card-game">
                      <FaGamepad />
                      {gameId && !item.gameDeleted ? (
                        <Link href={`/games/preview/${gameId}`} target="_blank" title={item.game?.title}>
                          {item.game?.title || "—"}
                        </Link>
                      ) : (
                        <span className="muted">{item.game?.title || r.deletedGameName}</span>
                      )}
                    </div>
                    <div className="stage-chips">
                      <span className="stage-badge">{stageName}</span>
                      {/* The try this photo was sent on (first / second / last) */}
                      <span className={`try-chip try-${getTryKey(item.attempts)}`}>
                        {getTryLabel(t.games, item.attempts)}
                      </span>
                      <span className="credit-chip">
                        <CoinIcon /> {formatCredits(item.earnedCredits)}/{item.stage?.credits == null ? "—" : formatCredits(item.stage.credits)}
                      </span>
                    </div>
                  </div>

                  {canReview ? (
                    <div className="review-actions">
                      <button
                        type="button"
                        className="reject-btn"
                        disabled={Boolean(reviewing)}
                        onClick={() => handleReview(item, false)}
                        title={item.attempts >= 3 ? r.rejectFinalNote : r.rejectRetryNote}
                      >
                        <FaXmark />
                        {reviewing === `${keyBase}-false` ? r.saving : r.reject}
                      </button>
                      <button
                        type="button"
                        className="approve-btn"
                        disabled={Boolean(reviewing)}
                        onClick={() => handleReview(item, true)}
                      >
                        <FaCheck />
                        {reviewing === `${keyBase}-true` ? r.saving : r.approve}
                      </button>
                    </div>
                  ) : null}
                </div>

                {item.stage?.question ? (
                  <p className="question">{item.stage.question}</p>
                ) : null}

                {isPending && item.gameDeleted ? (
                  <div className="card-warning">
                    <FaTriangleExclamation /> {r.gameDeleted}
                  </div>
                ) : null}

                <div className="review-photos">
                  {[
                    { url: submittedUrl, label: r.submittedPhoto, tone: "player" },
                    { url: referenceUrl, label: r.referencePhoto, tone: "ref" },
                  ].map((ph) => (
                    <figure key={ph.tone} className={`photo ${ph.tone}`}>
                      {ph.url ? (
                        <a href={ph.url} target="_blank" rel="noreferrer" title={r.openFull}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={ph.url} alt={ph.label} loading="lazy" />
                        </a>
                      ) : (
                        <div className="photo-empty">{r.noPhoto}</div>
                      )}
                      <figcaption>{ph.label}</figcaption>
                    </figure>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 ? (
        <Pagination
          pageCount={totalPages}
          screenSize={screenSize}
          isDashBoard={true}
          forcePage={page - 1}
          onPageChange={(selected) => setPage(selected.selected + 1)}
        />
      ) : null}
    </div>
  );
}

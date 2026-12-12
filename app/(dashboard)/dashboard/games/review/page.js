"use client";

import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CircleAlert } from "lucide-react";
import { FaCheck, FaXmark, FaHourglassHalf, FaCoins, FaUser } from "react-icons/fa6";
import useTranslate from "@/Contexts/useTranslation";
import { mainContext } from "@/Contexts/mainContext";
import { getTryKey, getTryLabel } from "@/utils/gameTries";
import { useNotification } from "@/Contexts/NotificationContext";
import { getOne as getGame } from "@/services/games/games.service";
import { getProgress, reviewPhotoStage } from "@/services/userGames/userGames.service";
import { normalizeUserGame, localizeGame } from "@/services/normalizers/productNormalizer";
import "@/styles/dashboard/forms.css";
import "@/styles/dashboard/games-review.css";

const STATUS_ICONS = {
  pending_review: <FaHourglassHalf />,
  correct: <FaCheck />,
  failed: <FaXmark />,
};

const getId = (value) => (value && typeof value === "object" ? value._id || value.id : value);
const getPhotoUrl = (value) =>
  value && typeof value === "object" ? value.url || value.secure_url || "" : value || "";

export default function GamePhotoReviewPage() {
  const t = useTranslate();
  const r = t.dashboard.gameReview;
  const { addNotification } = useNotification();
  const { locale } = useContext(mainContext);
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryUserGame = searchParams.get("userGame") || "";
  const queryStage = searchParams.get("stage");

  const [lookupId, setLookupId] = useState(queryUserGame);
  const [userGame, setUserGame] = useState(null);
  const [gameData, setGame] = useState(null);
  const game = useMemo(() => localizeGame(gameData, locale), [gameData, locale]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reviewing, setReviewing] = useState(null); // `${index}-${approved}`

  const loadUserGame = useCallback(
    async (id) => {
      if (!id) return;
      setLoading(true);
      setError("");
      try {
        const { userGame: ug } = await getProgress(id);
        if (!ug) throw new Error(r.notFound);
        setUserGame(ug);

        const gameId = getId(ug.game);
        setGame(gameId ? await getGame(gameId) : null);
      } catch (err) {
        setUserGame(null);
        setGame(null);
        setError(err?.response?.data?.message || err?.message || r.notFound);
      } finally {
        setLoading(false);
      }
    },
    [r.notFound],
  );

  useEffect(() => {
    setLookupId(queryUserGame);
    if (queryUserGame) loadUserGame(queryUserGame);
  }, [queryUserGame, loadUserGame]);

  const handleLookup = (event) => {
    event.preventDefault();
    const id = lookupId.trim();
    if (!id) {
      setError(r.idRequired);
      return;
    }
    router.push(`/dashboard/games/review?userGame=${encodeURIComponent(id)}`);
    if (id === queryUserGame) loadUserGame(id);
  };

  const handleReview = async (stageIndex, approved) => {
    setReviewing(`${stageIndex}-${approved}`);
    try {
      const res = await reviewPhotoStage(userGame.id, stageIndex, approved);
      if (res?.data) setUserGame(normalizeUserGame(res.data));
      else await loadUserGame(userGame.id);
      addNotification({
        type: "success",
        message: res?.message || (approved ? r.approvedMsg : r.rejectedMsg),
      });
    } catch (err) {
      addNotification({
        type: "warning",
        message: err?.response?.data?.message || "Something went wrong",
      });
    } finally {
      setReviewing(null);
    }
  };

  const gameStages = game?.stages || [];
  const photoEntries = (userGame?.finishedStages || [])
    .filter((fs) => fs.type === "photo")
    .map((fs) => ({
      ...fs,
      stage: gameStages.find((st) => Number(st.index) === Number(fs.index)) || null,
    }))
    .sort((a, b) => {
      // Requested stage first, then anything waiting for review
      const score = (x) =>
        (queryStage !== null && Number(x.index) === Number(queryStage) ? 2 : 0) +
        (x.status === "pending_review" ? 1 : 0);
      return score(b) - score(a);
    });

  const player = userGame?.user && typeof userGame.user === "object" ? userGame.user : null;
  const statusLabel = (status) => r.statuses?.[status] || status;

  return (
    <div className="body game-review-page">
      <form noValidate onSubmit={handleLookup}>
        <div className="row-holder lookup-row">
          <div className="box forInput">
            <label htmlFor="userGameId">{r.userGameId}</label>
            <div className="inputHolder">
              <div className="holder">
                <input
                  id="userGameId"
                  type="text"
                  value={lookupId}
                  placeholder={r.userGameIdPlaceholder}
                  onChange={(e) => {
                    setLookupId(e.target.value);
                    setError("");
                  }}
                />
              </div>
              {error ? (
                <span className="error">
                  <CircleAlert />
                  {error}
                </span>
              ) : null}
            </div>
          </div>
          <button
            type="submit"
            className={`main-button submit-button ${loading ? "is-loading" : ""}`}
            disabled={loading}
          >
            <span className="submit-button-label">{r.load}</span>
            <span className="submit-button-loader" aria-hidden={!loading}>
              <span className="loader"></span>
            </span>
          </button>
        </div>
        <p className="review-hint">{r.lookupHint}</p>
      </form>

      {userGame ? (
        <>
          <div className="review-summary">
            <div className="summary-item">
              <span>{r.game}</span>
              {game ? (
                <Link href={`/games/preview/${game.id}`} target="_blank">
                  {game.title}
                </Link>
              ) : (
                <strong>—</strong>
              )}
            </div>
            <div className="summary-item">
              <span>{r.player}</span>
              <strong>
                <FaUser /> {player?.username || player?.email || getId(userGame.user) || "—"}
              </strong>
            </div>
            <div className="summary-item">
              <span>{t.dashboard.tables.status}</span>
              <strong className={`status-pill ${userGame.status === "completed" ? "correct" : "pending_review"}`}>
                {statusLabel(userGame.status)}
              </strong>
            </div>
            <div className="summary-item">
              <span>{r.earned}</span>
              <strong>
                <FaCoins /> {userGame.earnedCredits}
              </strong>
            </div>
          </div>

          {photoEntries.length === 0 ? (
            <div className="review-empty">{r.noPhotoStages}</div>
          ) : (
            <div className="review-list">
              {photoEntries.map((entry) => {
                const isPending = entry.status === "pending_review";
                const submittedUrl = getPhotoUrl(entry.submittedAnswer);
                const referenceUrl = getPhotoUrl(entry.stage?.refrenceImg);
                const stageNumber =
                  gameStages.findIndex((st) => Number(st.index) === Number(entry.index)) + 1;

                return (
                  <div className={`review-card ${isPending ? "pending" : ""}`} key={entry.index}>
                    <div className="review-card-head">
                      <div className="stage-title">
                        <span className="stage-badge">
                          {t.dashboard.forms.stage} {stageNumber || entry.index + 1}
                        </span>
                        <h4>{entry.stage?.question || "—"}</h4>
                      </div>
                      <div className="stage-meta">
                        <span className={`status-pill ${entry.status}`}>
                          {STATUS_ICONS[entry.status]} {statusLabel(entry.status)}
                        </span>
                        {/* The try this photo was sent on (first / second / last) */}
                        <span className={`try-chip try-${getTryKey(entry.attempts)}`}>
                          {getTryLabel(t.games, entry.attempts)}
                        </span>
                        <span className="attempt-pill">
                          <FaCoins /> {entry.earnedCredits}/{entry.stage?.credits ?? "—"}
                        </span>
                      </div>
                    </div>

                    <div className="review-photos">
                      <figure>
                        <figcaption>{r.submittedPhoto}</figcaption>
                        {submittedUrl ? (
                          <a href={submittedUrl} target="_blank" rel="noreferrer">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={submittedUrl} alt={r.submittedPhoto} />
                          </a>
                        ) : (
                          <div className="photo-empty">{r.noPhoto}</div>
                        )}
                      </figure>
                      <figure>
                        <figcaption>{r.referencePhoto}</figcaption>
                        {referenceUrl ? (
                          <a href={referenceUrl} target="_blank" rel="noreferrer">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={referenceUrl} alt={r.referencePhoto} />
                          </a>
                        ) : (
                          <div className="photo-empty">{r.noPhoto}</div>
                        )}
                      </figure>
                    </div>

                    {isPending ? (
                      <div className="review-actions">
                        <button
                          type="button"
                          className="main-button approve-btn"
                          disabled={Boolean(reviewing)}
                          onClick={() => handleReview(entry.index, true)}
                        >
                          <FaCheck />
                          {reviewing === `${entry.index}-true` ? r.saving : r.approve}
                        </button>
                        <button
                          type="button"
                          className="main-button reject-btn"
                          disabled={Boolean(reviewing)}
                          onClick={() => handleReview(entry.index, false)}
                        >
                          <FaXmark />
                          {reviewing === `${entry.index}-false` ? r.saving : r.reject}
                        </button>
                        <p className="reject-note">
                          {entry.attempts >= 3 ? r.rejectFinalNote : r.rejectRetryNote}
                        </p>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : null}

    </div>
  );
}

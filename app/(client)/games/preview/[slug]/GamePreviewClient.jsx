"use client";
import "@/styles/pages/discover.css";
import "@/styles/pages/games.css";
import "@/styles/pages/game-preview.css";
import { useParams, useRouter } from "next/navigation";
import useTranslate from "@/Contexts/useTranslation";
import { useAuth } from "@/Contexts/AuthContext";
import { useState, useEffect, useCallback, useContext, useMemo } from "react";
import { mainContext } from "@/Contexts/mainContext";
import { localizeGame } from "@/services/normalizers/productNormalizer";
import {
  FaCoins,
  FaClock,
  FaLocationDot,
  FaListCheck,
  FaPlay,
  FaTriangleExclamation,
  FaTicket,
  FaCompass,
  FaRoute,
  FaScroll,
  FaLightbulb,
  FaCamera,
  FaXmark,
  FaTrophy,
  FaYoutube,
  FaFlagCheckered,
  FaBolt,
  FaHourglassEnd,
  FaRotateRight,
} from "react-icons/fa6";
import Image from "next/image";
import Link from "next/link";
import DisplayPrice from "@/components/DisplayPrice";
import QuestRoadmap from "@/components/games/QuestRoadmap";
import { TRY_PERCENTS, getTryKey, getTryLabel } from "@/utils/gameTries";
import * as gamesService from "@/services/games/games.service";
import * as userGamesService from "@/services/userGames/userGames.service";
import { goToLogin } from "@/utils/loginRedirect";

// Icon per try: first = quick win, second = retry, last = last chance
const TRY_ICONS = [<FaBolt key="first" />, <FaRotateRight key="second" />, <FaHourglassEnd key="last" />];

const fmt = (str = "", vars = {}) =>
  String(str).replace(/\{(\w+)\}/g, (_, key) => (vars[key] ?? `{${key}}`));

// Same stage key the play page uses to match finishedStages[].index
const getStageKey = (stage, idx) =>
  stage?.index !== undefined && stage?.index !== null ? Number(stage.index) : idx;

const RESOLVED = ["correct", "failed"];

export default function GamePreviewClient({ slug: propSlug }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const t = useTranslate();
  const g = t.games;
  const router = useRouter();
  const params = useParams();
  const slug = propSlug || params?.slug;
  const { locale } = useContext(mainContext);

  const [gameData, setGame] = useState(null);
  const game = useMemo(() => localizeGame(gameData, locale), [gameData, locale]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [starting, setStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [userGame, setUserGame] = useState(null);
  // Id of the game whose user progress has been looked up (success or not)
  const [checkedGameId, setCheckedGameId] = useState(null);

  const fetchGame = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const apiGame = await gamesService.getOne(slug);
      if (apiGame) setGame(apiGame);
      else setNotFound(true);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchGame();
  }, [fetchGame]);

  // Same requests the play page makes: start/resume (1 run per user per game)
  // then read its progress, so we know whether to offer Start or Continue.
  const gameId = game?._id;
  useEffect(() => {
    if (authLoading || !isAuthenticated || !gameId) {
      setUserGame(null);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const startRes = await userGamesService.startOrResumeGame(gameId);
        const ugId = startRes?.userGame?.id || startRes?.userGame?._id;
        if (!ugId) throw new Error("no user game");
        const progress = await userGamesService.getProgress(ugId);
        if (!cancelled) setUserGame(progress.userGame || startRes.userGame);
      } catch {
        // No progress info: the button falls back to a plain start.
        if (!cancelled) setUserGame(null);
      } finally {
        if (!cancelled) setCheckedGameId(gameId);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, gameId]);

  const handleStartGame = async () => {
    if (!isAuthenticated) {
      goToLogin(router);
      return;
    }

    const knownId = userGame?.id || userGame?._id;
    if (knownId) {
      setStarting(true);
      router.push(`/games/${slug}?userGameId=${knownId}`);
      return;
    }

    setStarting(true);
    setErrorMsg("");
    try {
      const res = await userGamesService.startOrResumeGame(game._id);
      const userGameId = res?.userGame?.id || res?.userGame?._id;
      if (!userGameId) throw new Error("start_error");
      router.push(`/games/${slug}?userGameId=${userGameId}`);
    } catch (err) {
      if (err?.response?.status === 401) {
        goToLogin(router);
        return;
      }
      // Kept as a lang key so it follows the current language
      const apiMsg = String(err?.response?.data?.message || err?.response?.data?.errors?.[0]?.msg || "");
      setErrorMsg(/credit|balance/i.test(apiMsg) ? "start_no_credits" : "start_error");
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="discover game-preview-page gp">
        <div className="container">
          <div className="gp-skeleton shimmer" />
        </div>
      </div>
    );
  }

  if (notFound || !game) {
    return (
      <div className="discover game-preview-page gp">
        <div className="container big-holder for-games">
          <div className="no-results-card">
            <div className="icon-wrapper">
              <FaTriangleExclamation className="search-off-icon" />
            </div>
            <h3 className="no-results-title">{g.game_not_found}</h3>
            <p className="no-results-desc">{g.game_not_found_desc}</p>
            <Link href="/games" className="main-button">
              {g.back_to_games}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const stages = game.stages || [];
  const price = Number(game.price || 0);
  const totalCredits =
    Number(game.totalCredits) ||
    stages.reduce((sum, st) => sum + (Number(st.credits) || 0), 0);

  // ---------- The user's run on this game ----------
  const finished = userGame?.finishedStages || [];
  const stageStates = stages.map((st, idx) => {
    const fs = finished.find((f) => f.index === getStageKey(st, idx));
    return {
      status: fs?.status || "in progress",
      attempts: fs?.attempts || 0,
      earned: fs?.earnedCredits || 0,
      hintUsed: Boolean(fs?.hintUsed),
    };
  });
  // Played = answered right or wrong, or a photo sent for review
  const playedCount = stageStates.filter((s) => s.status !== "in progress").length;
  const remainingCount = stageStates.filter((s) => s.status === "in progress").length;
  const nextIdx = stageStates.findIndex((s) => s.status === "in progress");
  const earned = userGame?.earnedCredits || 0;

  const hasStarted =
    earned > 0 || finished.some((f) => f.attempts > 0 || f.status !== "in progress");
  const runMode = !isAuthenticated
    ? "guest"
    : !userGame
      ? "unknown"
      : userGame.status === "completed" || (stages.length > 0 && remainingCount === 0)
        ? "completed"
        : hasStarted
          ? "resume"
          : "start";
  // Until we know whether this user already played, show a skeleton instead of
  // the briefing (price / stages / duration) so it doesn't flash then swap.
  const checking =
    authLoading || (isAuthenticated && Boolean(gameId) && checkedGameId !== gameId);

  const ctaLabel = starting
    ? g.preparing
    : checking
      ? g.checking_progress
      : runMode === "guest"
        ? g.login_button
        : runMode === "resume"
          ? g.continue_challenge
          : runMode === "completed"
            ? g.view_results
            : g.begin_challenge;
  const ctaIcon =
    runMode === "resume" ? <FaYoutube /> : runMode === "completed" ? <FaTrophy /> : <FaPlay />;

  const hasRun = runMode === "resume" || runMode === "completed";
  // Per-step results go on the roadmap, not in the progress card
  const roadmapProgress = hasRun
    ? stageStates.map((s, idx) => ({ ...s, isNext: runMode === "resume" && idx === nextIdx }))
    : null;

  const stats = [
    {
      key: "fee",
      wide: true,
      icon: <FaTicket />,
      label: g.entry_fee,
      value:
        price > 0 ? (
          <DisplayPrice price={price} sale={game.discount} />
        ) : (
          <span className="gp-free">{g.free_to_play}</span>
        ),
    },
    {
      key: "stages",
      icon: <FaListCheck />,
      label: g.stages,
      value: (
        <>
          {stages.length} <small>{g.steps_to_play}</small>
        </>
      ),
    },
    {
      key: "time",
      icon: <FaClock />,
      label: g.duration,
      value: <span className="gp-ellipsis">{game.expectedTime}</span>,
    },
  ];

  return (
    <div className="discover game-preview-page gp">
      <div className="title-holder pages container">
        <h1 className="main-title">
          <hr />
          {game.title}
          <hr />
        </h1>
        {game.placeName ? (
          <p className="sub-title">
            <FaLocationDot /> {game.placeName}
          </p>
        ) : null}
      </div>

      <div className="container">
        {/* ================= HERO ================= */}
        <section className="gp-hero">
          <div className="gp-media">
            <Image
              src={game.image || game.placeImgs?.[0] || "/governorates/cairo.jpg"}
              alt={game.title || "Game"}
              fill
              priority
              sizes="(max-width: 900px) 100vw, 45vw"
              className="gp-media-img"
            />
            <span className="gp-media-shade" />

            {game.placeName ? (
              <Link href={`/places/${game.placeId}`} className="gp-glass-chip">
                <FaLocationDot /> {game.placeName}
              </Link>
            ) : null}

            {/* Nothing left to win once the quest is finished */}
            {!checking && runMode !== "completed" ? (
              <div className="gp-prize">
                <span className="gp-prize-coin">
                  <FaCoins />
                </span>
                <span className="gp-prize-text">
                  <small>{g.up_to}</small>
                  <strong>{totalCredits}</strong>
                  <small>{g.credits_to_win}</small>
                </span>
              </div>
            ) : null}
          </div>

          <div className="gp-info">
            <span className="gp-eyebrow">
              <FaCompass /> {g.preview_eyebrow}
            </span>
            <p className="gp-desc">{game.desc}</p>

            {/* Briefing stats only before the first play; after that, progress takes their place */}
            {checking ? (
              <div className="gp-info-skeleton" aria-busy="true" aria-label={g.checking_progress}>
                <span className="gp-sk-block wide shimmer" />
                <span className="gp-sk-block shimmer" />
                <span className="gp-sk-block shimmer" />
                <span className="gp-sk-line shimmer" />
              </div>
            ) : runMode === "resume" || runMode === "completed" ? null : (
              <div className="gp-stats">
                {stats.map((stat) => (
                  <div className={`gp-stat ${stat.wide ? "wide" : ""}`} key={stat.key}>
                    <span className="gp-stat-icon">{stat.icon}</span>
                    <span className="gp-stat-label">{stat.label}</span>
                    <span className="gp-stat-value">{stat.value}</span>
                  </div>
                ))}
              </div>
            )}

            {runMode === "resume" || runMode === "completed" ? (
              <div className={`gp-progress ${runMode}`}>
                <div className="gp-progress-head">
                  <span className="gp-progress-title">
                    {runMode === "completed" ? <FaFlagCheckered /> : <FaRoute />}
                    {runMode === "completed" ? g.progress_completed : g.your_progress}
                  </span>
                </div>

                <div className="gp-progress-grid">
                  <div className="gp-progress-cell coins">
                    <small>{g.coins_collected}</small>
                    <strong>
                      <FaCoins /> {earned}
                      <em>{fmt(g.of_total, { total: totalCredits })}</em>
                    </strong>
                  </div>
                  <div className="gp-progress-cell">
                    <small>{g.steps_done}</small>
                    <strong>
                      {playedCount}
                      <em>{fmt(g.of_total, { total: stages.length })}</em>
                    </strong>
                  </div>
                </div>
              </div>
            ) : runMode === "start" ? (
              <p className="gp-cta-note">{fmt(g.fresh_note, { coins: totalCredits })}</p>
            ) : null}

            {errorMsg && <div className="error-alert-banner">{g[errorMsg] || g.start_error}</div>}

            <div className="gp-cta-row">
              {checking ? (
                <span className="gp-sk-cta shimmer" aria-hidden="true" />
              ) : (
                <button
                  type="button"
                  className={`main-button gp-start back-light-animation ${runMode}`}
                  onClick={handleStartGame}
                  disabled={starting || checking}
                >
                  <span className="gp-start-icon">{ctaIcon}</span>
                  <span>{ctaLabel}</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ================= ROADMAP ================= */}
        <section className="gp-roadmap-section">
          <div className="gp-section-head">
            <span className="gp-section-icon">
              <FaRoute />
            </span>
            <div>
              <h3>{g.stages_roadmap}</h3>
              <p>{g.roadmap_sub}</p>
            </div>
          </div>

          {/* Reward rules — the one place attempts are explained */}
          <div className="gp-rules">
            <div className="gp-rules-head">
              <span className="gp-rules-icon">
                <FaScroll />
              </span>
              <div>
                <h4>{g.rules_title}</h4>
                <p>{g.rules_sub}</p>
              </div>
            </div>

            <ol className="gp-rules-tiers">
              {TRY_PERCENTS.map((tier, i) => (
                <li className={`gp-tier try-${getTryKey(i + 1)}`} key={tier}>
                  <span className="gp-tier-num">{TRY_ICONS[i]}</span>
                  <span className="gp-tier-text">
                    <small>{getTryLabel(g, i + 1)}</small>
                    <strong>
                      {tier}% <em>{g.rule_of_coins}</em>
                    </strong>
                  </span>
                  <span className="gp-tier-bar">
                    <span style={{ width: `${tier}%` }} />
                  </span>
                </li>
              ))}
              <li className="gp-tier fail">
                <span className="gp-tier-num">
                  <FaXmark />
                </span>
                <span className="gp-tier-text">
                  <small>{g.rule_fail}</small>
                  <strong>
                    0% <em>{g.rule_fail_desc}</em>
                  </strong>
                </span>
                <span className="gp-tier-bar">
                  <span style={{ width: "0%" }} />
                </span>
              </li>
            </ol>

            <ul className="gp-rules-notes">
              <li>
                <FaLightbulb /> {g.rule_hint_note}
              </li>
              <li>
                <FaCamera /> {g.rule_photo_note}
              </li>
            </ul>
          </div>

          <QuestRoadmap stages={stages} progress={roadmapProgress} />
        </section>
      </div>
    </div>
  );
}

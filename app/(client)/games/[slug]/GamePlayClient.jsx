"use client";
import "@/styles/pages/discover.css";
import "@/styles/pages/game-play.css";
import React, { useState, useContext, useEffect, useCallback, useMemo, useRef } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import useTranslate from "@/Contexts/useTranslation";
import { mainContext } from "@/Contexts/mainContext";
import { useAuth } from "@/Contexts/AuthContext";
import * as gamesService from "@/services/games/games.service";
import * as userGamesService from "@/services/userGames/userGames.service";
import { localizeGame, getOptionPosition } from "@/services/normalizers/productNormalizer";
import { TRY_PERCENTS, getTryKey, getTryLabel } from "@/utils/gameTries";
import { creditsText, creditsUnit, formatCredits } from "@/utils/credits";
import useGameSounds from "@/hooks/client/useGameSounds";
import { AnimatedNumber, usePlayFx } from "@/components/games/PlayFx";
import HeartBreakFx from "@/components/games/HeartBreakFx";
import { GrLanguage } from "react-icons/gr";
import {
  FaLightbulb,
  FaCheck,
  FaXmark,
  FaCamera,
  FaListCheck,
  FaHourglassHalf,
  FaTrophy,
  FaArrowRight,
  FaArrowLeft,
  FaRotateRight,
  FaLock,
  FaTriangleExclamation,
  FaHeart,
  FaHeartCrack,
  FaVolumeHigh,
  FaVolumeXmark,
  FaLocationDot,
  FaBolt,
  FaEye,
} from "react-icons/fa6";
import CoinIcon from "@/components/credits/CoinIcon";
import Host from "@/components/cast/Host";

const MAX_ATTEMPTS = 3;
// Sitting on the same step this long with the hint unused draws attention to it
const HINT_NUDGE_MS = 10000;
// Must match the .gpl-stage.leaving animation duration in game-play.css
const STEP_EXIT_MS = 380;

const fmt = (str = "", vars = {}) =>
  String(str).replace(/\{(\w+)\}/g, (_, key) => (vars[key] ?? `{${key}}`));
const round1 = (n) => Math.round(n * 10) / 10;

const getStageKey = (stage, idx) =>
  stage?.index !== undefined && stage?.index !== null ? Number(stage.index) : idx;

// Messages are kept as lang keys (not text) and turned into text at render
// time, so they follow the current language — the API answers in English.
const isCreditsError = (err) =>
  /credit|balance/i.test(
    String(err?.response?.data?.message || err?.response?.data?.errors?.[0]?.msg || ""),
  );

const isResolvedStatus = (status) => status === "correct" || status === "failed";

/**
 * The player's submitted photo inside its frame. Shows a skeleton until the
 * image has loaded, and only then stamps it (review / approved / rejected),
 * so the stamp never floats over an empty frame.
 */
function SubmittedPhoto({ url, stamp }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  // Rendered client-side only (after the progress fetch), so React attaches
  // onLoad before the image is inserted — it fires for cached images too.

  const ready = !url || loaded || failed;

  return (
    <div className={`gpl-photo-frame ${ready ? "" : "is-loading shimmer"}`}>
      {url && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt="Submitted"
          className={loaded ? "is-loaded" : ""}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      ) : null}
      {!ready || !url || failed ? <FaCamera className="gpl-photo-placeholder" /> : null}
      {ready ? <span className="gpl-stamp">{stamp}</span> : null}
    </div>
  );
}

export default function GamePlayClient({ slug: propSlug }) {
  const { locale, toggleLocale } = useContext(mainContext);
  const {
    isAuthenticated,
    loading: authLoading,
    updateCreditsBalance,
    refreshUser,
  } = useAuth();
  const t = useTranslate();
  const g = t.games;
  const params = useParams();
  const searchParams = useSearchParams();
  const { play, muted, toggleMuted } = useGameSounds();
  const fx = usePlayFx();
  // the guardian (or bissa, on photo steps) who stands over the answers
  const guide = useRef(null);

  const slug = propSlug || params?.slug;
  const initialUserGameId = searchParams.get("userGameId");

  const [gameData, setGame] = useState(null);
  // Display text follows the site language; structure is the same in every language.
  const game = useMemo(() => localizeGame(gameData, locale), [gameData, locale]);
  const [userGameId, setUserGameId] = useState(initialUserGameId || null);
  const [userGame, setUserGame] = useState(null);
  const [reveals, setReveals] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [sessionError, setSessionError] = useState("");

  const [activeStageIndex, setActiveStageIndex] = useState(0);
  // Step transition: the card dissolves out ("leaving"), then the next one
  // settles in from the travel direction. null dir = first open (intro).
  const [stepDir, setStepDir] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const leavingRef = useRef(false);
  const introPlayedRef = useRef(false);

  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [submittingChoose, setSubmittingChoose] = useState(false);
  // { type, msg, ...vars } — text is built at render time (see feedbackText)
  const [feedback, setFeedback] = useState(null);

  const [selectedPhotoFile, setSelectedPhotoFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState("");
  const [submittingPhoto, setSubmittingPhoto] = useState(false);

  const [hintsByStage, setHintsByStage] = useState({});
  const [justUnlocked, setJustUnlocked] = useState(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [hintError, setHintError] = useState("");
  const [hintNudge, setHintNudge] = useState(false);

  const [shake, setShake] = useState(false);
  // Wrong answer: { id, rect, final, index } of the heart flying to the centre
  const [heartFx, setHeartFx] = useState(null);
  const livesRef = useRef(null);
  const clearHeartFx = useCallback(() => setHeartFx(null), []);
  const [victoryOpen, setVictoryOpen] = useState(false);

  const fileInputRef = useRef(null);
  const timers = useRef([]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  const applyProgress = useCallback((progress) => {
    setUserGame(progress.userGame);
    setReveals(progress.reveals || {});
  }, []);

  // ---------------- Load game + start/resume the run ----------------
  const initGame = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    setSessionError("");

    let resolvedGame = null;
    try {
      resolvedGame = await gamesService.getOne(slug);
    } catch (err) {
      setLoadError(err?.response?.status === 404 ? "game_not_found" : "load_error");
      setLoading(false);
      return;
    }
    if (!resolvedGame) {
      setLoadError("game_not_found");
      setLoading(false);
      return;
    }
    setGame(resolvedGame);

    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    try {
      let ugId = initialUserGameId;
      if (!ugId) {
        const startRes = await userGamesService.startOrResumeGame(resolvedGame._id);
        ugId = startRes?.userGame?.id || startRes?.userGame?._id;
      }
      if (ugId) {
        setUserGameId(ugId);
        const progress = await userGamesService.getProgress(ugId);
        applyProgress(progress);

        const finished = progress.userGame?.finishedStages || [];
        const firstOpen = (resolvedGame.stages || []).findIndex((st, i) => {
          const fs = finished.find((f) => f.index === getStageKey(st, i));
          return !fs || fs.status === "in progress";
        });
        if (firstOpen !== -1) setActiveStageIndex(firstOpen);
      }
    } catch (err) {
      setSessionError(isCreditsError(err) ? "start_no_credits" : "start_error");
    } finally {
      setLoading(false);
    }
  }, [slug, initialUserGameId, isAuthenticated, applyProgress]);

  useEffect(() => {
    if (authLoading) return;
    initGame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, initialUserGameId, isAuthenticated, authLoading]);

  const stages = game?.stages || [];
  const currentStage = stages[activeStageIndex] || stages[0];
  const stageKey = getStageKey(currentStage, activeStageIndex);
  // An answer string from the API (any language) shown in the current language
  const optionLabel = (answer) => {
    const pos = getOptionPosition(currentStage, answer);
    return pos !== -1 ? currentStage.options[pos] : answer || "";
  };

  const getFinished = (key) => userGame?.finishedStages?.find((fs) => fs.index === key) || null;
  const getStageStatus = (key) => getFinished(key)?.status || "in progress";

  // Hint still on offer for the open step (exists, not used, step still playable)
  const currentStatusForHint = getStageStatus(stageKey);
  const hintWaiting =
    Boolean(currentStage?.hint) &&
    !hintsByStage[stageKey] &&
    !getFinished(stageKey)?.hintUsed &&
    currentStatusForHint === "in progress" &&
    userGame?.status !== "completed";

  // After HINT_NUDGE_MS on the same step, nudge the player toward the hint.
  // Switching steps (stageKey) restarts the clock; using the hint stops it.
  useEffect(() => {
    setHintNudge(false);
    if (!hintWaiting) return undefined;
    const id = setTimeout(() => setHintNudge(true), HINT_NUDGE_MS);
    return () => clearTimeout(id);
  }, [stageKey, hintWaiting]);

  // Options are re-labelled when the language changes: drop a half-made choice
  useEffect(() => {
    setSelectedAnswer("");
  }, [locale]);

  // Reset per-step UI when switching steps
  useEffect(() => {
    setSelectedAnswer("");
    setSelectedPhotoFile(null);
    setPhotoPreviewUrl("");
    setFeedback(null);
    setHintError("");
  }, [activeStageIndex]);

  // First open: play the intro in sync with the HUD/road/card dropping in.
  // Browsers block audio before any user interaction, so skip it on a cold
  // load (e.g. a refresh); arriving from the preview page's button is fine.
  useEffect(() => {
    const showingQuestions =
      !loading && !authLoading && game && isAuthenticated && userGameId && !sessionError;
    if (!showingQuestions || introPlayedRef.current) return;
    introPlayedRef.current = true;
    if (navigator.userActivation?.hasBeenActive !== true) return;
    const first = game.stages?.[activeStageIndex];
    const items = first?.type === "photo" ? 0 : first?.options?.length || 0;
    play("intro", { items });
  }, [loading, authLoading, game, isAuthenticated, userGameId, sessionError, activeStageIndex, play]);

  useEffect(() => {
    if (!photoPreviewUrl) return undefined;
    return () => URL.revokeObjectURL(photoPreviewUrl);
  }, [photoPreviewUrl]);

  const refreshProgress = async () => {
    const progress = await userGamesService.getProgress(userGameId);
    applyProgress(progress);
    return progress;
  };

  // Steps open in order: you can go back freely, but not past the first step
  // that is still open (not solved / lost / photo pending).
  const getFurthestReachable = () => {
    const firstOpen = stages.findIndex(
      (st, i) => getStageStatus(getStageKey(st, i)) === "in progress",
    );
    return firstOpen === -1 ? stages.length - 1 : firstOpen;
  };

  const goToStep = (idx) => {
    if (idx === activeStageIndex || idx < 0 || idx >= stages.length) return;
    if (idx > getFurthestReachable()) return;
    if (leavingRef.current) return;
    const dir = idx > activeStageIndex ? "next" : "prev";
    play("step", { dir });

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setStepDir(dir);
      setActiveStageIndex(idx);
      return;
    }

    leavingRef.current = true;
    setStepDir(dir);
    setLeaving(true);
    later(() => {
      setActiveStageIndex(idx);
      setLeaving(false);
      leavingRef.current = false;
    }, STEP_EXIT_MS);
  };

  const triggerShake = () => {
    setShake(true);
    later(() => setShake(false), 650);
  };

  const guideReacts = (move, lines) => {
    guide.current?.play(move);
    guide.current?.say(Array.isArray(lines) ? lines[Math.floor(Math.random() * lines.length)] : lines);
  };

  // `defeat`: the run ended without a single solved step — no confetti,
  // a sad sting and the "defeat" card instead of the trophy.
  const celebrateIfCompleted = (gameStatus, defeat = false) => {
    if (gameStatus !== "completed") return;
    later(() => {
      setVictoryOpen(true);
      if (defeat) {
        play("defeat");
        return;
      }
      play("victory");
      fx.confetti(90, 1.5);
      fx.coins(null, { count: 22, power: 1.9 });
      later(() => fx.confetti(60, 1.2), 700);
    }, 1300);
  };

  // ---------------- Actions ----------------
  const handleSelect = (opt) => {
    play("tick");
    setSelectedAnswer(opt);
  };

  const handleSubmitChoose = async () => {
    if (!selectedAnswer || submittingChoose || !userGameId) return;
    setSubmittingChoose(true);
    setFeedback(null);

    // Where the heart that a miss would cost sits right now (the last full
    // one) — the lives row may re-render or disappear once progress refreshes.
    const fullHearts = livesRef.current?.querySelectorAll(".gpl-life.full") || [];
    const heartIndex = fullHearts.length - 1;
    const heartRect = fullHearts[heartIndex]?.getBoundingClientRect() || null;
    const launchHeart = (final) => {
      const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (reduceMotion) return;
      setHeartFx({ id: Date.now(), rect: heartRect, final, index: heartIndex });
    };

    try {
      const res = await userGamesService.submitChooseStage(userGameId, stageKey, selectedAnswer);
      await refreshProgress();

      if (res.correct) {
        play("correct");
        later(() => play("coin"), 380);
        fx.confetti(46);
        fx.coins(res.earnedCredits);
        fx.flash("good");
        guideReacts("cheer", t.cast.spots.play.correct);
        setFeedback({ type: "correct", msg: "correct", credits: res.earnedCredits ?? 0 });
        refreshUser?.();
      } else if (res.status === "failed") {
        play("fail");
        fx.flash("bad");
        triggerShake();
        launchHeart(true);
        guideReacts("startle", t.cast.spots.play.failed);
        // Out of tries: the reveal box below says what the answer was, so no
        // extra error toast unless that box isn't available.
        setFeedback({ type: "failed", msg: "reveal", answer: res.correctAnswer });
      } else {
        play("wrong");
        fx.flash("bad");
        triggerShake();
        launchHeart(false);
        guideReacts("startle", t.cast.spots.play.wrong);
        setFeedback({
          type: "wrong",
          msg: "wrong",
          // attemptsLeft 2 -> the second try is next, 1 -> the last one
          nextTry: MAX_ATTEMPTS - (res.attemptsLeft ?? 1) + 1,
        });
      }
      setSelectedAnswer("");
      // Other steps' results come from this render; this one only counts if
      // it was just solved.
      const solvedSoFar = stages.filter(
        (st, idx) => getStageStatus(getStageKey(st, idx)) === "correct",
      ).length;
      celebrateIfCompleted(res.gameStatus, !res.correct && solvedSoFar === 0);
    } catch (err) {
      play("wrong");
      setFeedback({ type: "failed", msg: "submit_error" });
    } finally {
      setSubmittingChoose(false);
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    play("tick");
    setSelectedPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
    setFeedback(null);
  };

  const handleSubmitPhoto = async () => {
    if (!selectedPhotoFile || submittingPhoto || !userGameId) return;
    setSubmittingPhoto(true);
    setFeedback(null);
    play("upload");

    try {
      const res = await userGamesService.submitPhotoStage(userGameId, stageKey, selectedPhotoFile);
      await refreshProgress();
      setSelectedPhotoFile(null);
      setPhotoPreviewUrl("");
      play("pending");
      guideReacts("snap", t.cast.spots.photo.sent);
      setFeedback({ type: "pending", msg: "photo_pending" });
    } catch (err) {
      play("wrong");
      guideReacts("startle", t.cast.spots.photo.failed);
      setFeedback({ type: "failed", msg: "upload_error" });
    } finally {
      setSubmittingPhoto(false);
    }
  };

  const handleUnlockHint = async () => {
    if (hintLoading || !userGameId) return;
    setHintLoading(true);
    setHintError("");

    try {
      const res = await userGamesService.useHint(userGameId, stageKey);
      const cost = Number(res.cost || 0);
      // res.hint is the base (English) text; the localized one is preferred below
      setHintsByStage((prev) => ({ ...prev, [stageKey]: { text: res.hint, cost } }));
      setJustUnlocked(stageKey);
      play("hint");
      guideReacts("hush", t.cast.spots.play.hint);
      if (cost > 0) later(() => play("coin"), 250);
      if (res.creditsBalance !== undefined) updateCreditsBalance(res.creditsBalance);
      else refreshUser?.();
      await refreshProgress();
    } catch (err) {
      play("wrong");
      setHintError(isCreditsError(err) || err?.response?.status === 402 ? "not_enough_credits" : "hint_error");
    } finally {
      setHintLoading(false);
    }
  };

  // ---------------- Loading / error / guest states ----------------
  if (loading || authLoading) {
    return (
      <div className="gpl container">
        <div className="gpl-skeleton hud shimmer" />
        <div className="gpl-skeleton road shimmer" />
        <div className="gpl-skeleton card shimmer" />
      </div>
    );
  }

  const renderStateCard = ({ icon, title, desc, action }) => (
    <div className="gpl container">
      <div className="no-results-card">
        <div className="icon-wrapper">{icon}</div>
        <h3 className="no-results-title">{title}</h3>
        {desc ? <p className="no-results-desc">{desc}</p> : null}
        {action}
      </div>
    </div>
  );

  if (loadError || !game) {
    return renderStateCard({
      icon: <FaTriangleExclamation className="search-off-icon" />,
      title: g.game_not_found,
      desc: loadError && loadError !== "game_not_found" ? g[loadError] : g.game_not_found_desc,
      action: (
        <Link href="/games" className="main-button">
          {g.back_to_games}
        </Link>
      ),
    });
  }

  if (!isAuthenticated) {
    return renderStateCard({
      icon: <FaLock className="search-off-icon" />,
      title: game.title,
      desc: g.login_to_play,
      action: (
        <Link href={`/register?redirect=/games/${slug}`} className="main-button">
          {g.login_button}
        </Link>
      ),
    });
  }

  if (sessionError || !userGameId) {
    return renderStateCard({
      icon: <FaTriangleExclamation className="search-off-icon" />,
      title: game.title,
      desc: g[sessionError] || g.start_error,
      action: (
        <Link href={`/games/preview/${slug}`} className="main-button">
          {g.back_to_preview}
        </Link>
      ),
    });
  }

  // ---------------- Derived state ----------------
  const finishedCurrent = getFinished(stageKey);
  const currentStatus = finishedCurrent?.status || "in progress";
  const attemptsMade = finishedCurrent?.attempts || 0;
  const isCompleted = userGame?.status === "completed";
  const isCurrentResolved = isResolvedStatus(currentStatus);
  const isPending = currentStatus === "pending_review";
  const isLocked = isCompleted || isCurrentResolved;
  const isPhoto = currentStage?.type === "photo";
  const currentReveal = reveals?.[String(stageKey)];
  const stageCredits = Number(currentStage?.credits) || 0;
  const totalCredits = round1(
    stages.reduce((sum, st) => sum + (Number(st?.credits) || 0), 0),
  );

  const resolvedCount = stages.filter((st, idx) =>
    isResolvedStatus(getStageStatus(getStageKey(st, idx))),
  ).length;
  const solvedCount = stages.filter(
    (st, idx) => getStageStatus(getStageKey(st, idx)) === "correct",
  ).length;
  // Finished without solving a single step
  const isDefeat = isCompleted && stages.length > 0 && solvedCount === 0;
  const progressPercent = stages.length ? Math.round((resolvedCount / stages.length) * 100) : 0;

  const tierIndex = Math.min(attemptsMade, MAX_ATTEMPTS - 1);
  const winNow = round1((stageCredits * TRY_PERCENTS[tierIndex]) / 100);
  const currentTry = tierIndex + 1;
  const livesLeft = Math.max(0, MAX_ATTEMPTS - attemptsMade);

  // Hint
  const stageHint = currentStage?.hint || null;
  const sessionHint = hintsByStage[stageKey];
  // Prefer the game's own hint text in the current language; the hint API
  // only returns the base (English) text.
  const shownHint =
    sessionHint || finishedCurrent?.hintUsed
      ? {
          text: stageHint?.text || sessionHint?.text || "",
          cost: sessionHint
            ? sessionHint.cost
            : stageHint?.isFree
              ? 0
              : Number(stageHint?.cost || 0),
        }
      : null;
  const isPaidHint = stageHint && !stageHint.isFree && Number(stageHint.cost) > 0;

  // Choose: submitted / correct options
  const submittedChoice =
    typeof finishedCurrent?.submittedAnswer === "string" ? finishedCurrent.submittedAnswer : "";
  const revealedCorrect = currentReveal?.correctAnswer || "";
  // Answers are stored in whatever language they were given in; compare by
  // option position so they still line up after switching language.
  const submittedPos = getOptionPosition(currentStage, submittedChoice);
  const correctPos = getOptionPosition(currentStage, revealedCorrect);
  const getOptionState = (optIdx) => {
    if (currentStatus === "correct" && optIdx === submittedPos) return "correct";
    if (currentStatus === "failed") {
      if (correctPos !== -1 && optIdx === correctPos) return "correct";
      if (optIdx === submittedPos) return "wrong";
    }
    return "";
  };

  const submittedPhotoUrl =
    finishedCurrent?.submittedAnswer && typeof finishedCurrent.submittedAnswer === "object"
      ? finishedCurrent.submittedAnswer.url
      : "";

  const isLastStep = activeStageIndex === stages.length - 1;

  // Toast text, built from the current language on every render
  const feedbackText = !feedback
    ? ""
    : feedback.msg === "correct"
      ? fmt(g.correct_feedback, { credits: creditsText(feedback.credits, locale) })
      : feedback.msg === "wrong"
        ? fmt(g.wrong_feedback, { try: getTryLabel(g, feedback.nextTry) })
        : feedback.msg === "reveal"
          ? currentReveal
            ? ""
            : `${g.correct_answer_revealed} ${optionLabel(feedback.answer)}`
          : g[feedback.msg] || "";
  // The step is "done" for moving on once it is solved, lost or (photo) pending
  const canMoveOn = isCurrentResolved || isPending || isCompleted;
  const furthestReachable = getFurthestReachable();
  const PrevIcon = locale === "AR" ? FaArrowRight : FaArrowLeft;
  const NextIcon = locale === "AR" ? FaArrowLeft : FaArrowRight;

  const ringRadius = 22;
  const ringCirc = 2 * Math.PI * ringRadius;

  return (
    <div className="gpl container">
      {fx.layer}
      <HeartBreakFx fx={heartFx} onDone={clearHeartFx} />

      {/* ================= HUD ================= */}
      <div className="gpl-hud">
        <Link href={`/games/preview/${slug}`} className="gpl-icon-btn" title={g.back_to_preview}>
          <PrevIcon />
        </Link>

        <div className="gpl-hud-title">
          {game.placeName ? (
            <span className="gpl-hud-place" title={game.placeName}>
              <FaLocationDot />
              <span className="gpl-hud-place-text">{game.placeName}</span>
            </span>
          ) : null}
          <h1>{game.title}</h1>
        </div>

        <div className="gpl-hud-stats">
          <div className="gpl-ring" title={g.quest_progress}>
            <svg viewBox="0 0 52 52" aria-hidden="true">
              <circle className="track" cx="26" cy="26" r={ringRadius} />
              <circle
                className="fill"
                cx="26"
                cy="26"
                r={ringRadius}
                strokeDasharray={ringCirc}
                strokeDashoffset={ringCirc * (1 - progressPercent / 100)}
              />
            </svg>
            <span className="gpl-ring-text">
              {resolvedCount}/{stages.length}
            </span>
          </div>

          <div className="gpl-pill earned" title={g.earned_label}>
            <CoinIcon />
            <span className="gpl-pill-value">
              <AnimatedNumber value={userGame?.earnedCredits || 0} />
              <span className="gpl-pill-total">/ {formatCredits(totalCredits)}</span>
            </span>
            <small>{g.earned_short}</small>
          </div>

          <div className="gpl-hud-tools">
            {/* Switch language mid-game: questions, hints and messages follow */}
            <button
              type="button"
              className="gpl-icon-btn lang"
              onClick={toggleLocale}
              title={t.header?.change_language}
              aria-label={t.header?.change_language}
              lang={locale === "AR" ? "en" : "ar"}
            >
              <GrLanguage />
            </button>
            <button
              type="button"
              className={`gpl-icon-btn sound ${muted ? "muted" : ""}`}
              onClick={toggleMuted}
              title={muted ? g.sound_off : g.sound_on}
              aria-label={muted ? g.sound_off : g.sound_on}
            >
              {muted ? <FaVolumeXmark /> : <FaVolumeHigh />}
            </button>
          </div>
        </div>
      </div>

      {/* ================= STEP ROAD ================= */}
      <nav className="gpl-road" aria-label={g.quest_progress}>
        {/* The inner row grows with the steps, so the dashed line behind them
            runs the full scroll width, not just the visible part */}
        <div className="gpl-road-inner">
          {/* Plain dashed line: step results show on the dots, not as a filling bar */}
          <span className="gpl-road-track" />
          {stages.map((st, idx) => {
            const status = getStageStatus(getStageKey(st, idx));
            const type = st.type === "photo" ? "photo" : "choose";
            const lockedAhead = idx > furthestReachable;
            return (
              <button
                key={getStageKey(st, idx)}
                type="button"
                className={`gpl-road-node ${type} ${status.replace(" ", "-")} ${
                  idx === activeStageIndex ? "current" : ""
                } ${lockedAhead ? "locked" : ""}`}
                onClick={() => goToStep(idx)}
                disabled={lockedAhead}
                title={lockedAhead ? g.step_locked_hint : undefined}
                aria-current={idx === activeStageIndex ? "step" : undefined}
              >
                <span className="gpl-road-dot">
                  {status === "correct" ? (
                    <FaCheck />
                  ) : status === "failed" ? (
                    <FaXmark />
                  ) : status === "pending_review" ? (
                    <FaHourglassHalf />
                  ) : lockedAhead ? (
                    <FaLock />
                  ) : (
                    idx + 1
                  )}
                </span>
                <span className="gpl-road-label">
                  {type === "photo" ? <FaCamera /> : <FaListCheck />}
                  {g.step_label} {idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Completed banner (after the overlay was closed / on revisit) */}
      {isCompleted && !victoryOpen ? (
        <div className={`gpl-completed ${isDefeat ? "defeat" : ""}`}>
          <span className="gpl-completed-icon">
            {isDefeat ? <FaHeartCrack /> : <FaTrophy />}
          </span>
          <span className="gpl-completed-text">
            <strong>{isDefeat ? g.defeat_title : g.congrats_title}</strong>
            {isDefeat
              ? g.defeat_banner
              : fmt(g.completed_banner, { credits: creditsText(userGame?.earnedCredits, locale) })}
          </span>
          <Link href="/games" className="main-button">
            {g.explore_more}
          </Link>
        </div>
      ) : null}

      {/* ================= STEP CARD ================= */}
      <div className={`gpl-shaker ${shake ? "shake" : ""}`}>
      <section
        key={stageKey}
        className={`gpl-stage ${isPhoto ? "photo" : "choose"} ${currentStatus.replace(" ", "-")} ${
          stepDir ? `enter-${stepDir}` : "intro"
        } ${leaving ? `leaving leave-${stepDir}` : ""}`}
      >
        <div className="gpl-stage-top">
          {/* Step type, styled like the coins chip on the same row */}
          <span className="gpl-stage-type">
            {isPhoto ? <FaCamera /> : <FaListCheck />}
            {isPhoto ? g.photo_type : g.choose_type}
          </span>

          {currentStatus === "correct" ? (
            <span className="gpl-status correct">
              <FaCheck /> {g.solved_correctly}
            </span>
          ) : currentStatus === "failed" ? (
            <span className="gpl-status failed">
              <FaXmark /> {g.all_attempts_failed}
            </span>
          ) : isPending ? (
            <span className="gpl-status pending">
              <FaHourglassHalf /> {g.pending_admin_review}
            </span>
          ) : null}

          <span className="gpl-stage-coins">
            {isCurrentResolved ? `${formatCredits(finishedCurrent?.earnedCredits)} / ` : ""}
            {formatCredits(stageCredits)} <CoinIcon />
          </span>
        </div>

        {/* The question, what you win right now and the lives. Who is watching
            stands in the free corner beside them and takes no room of his own */}
        <div className="gpl-stand">
          <h2 className="gpl-question">{currentStage?.question || `${g.step_label} ${activeStageIndex + 1}`}</h2>
          {!isLocked && !isPending ? (
            <div className="gpl-stakes">
              <div className="gpl-win-now">
                <FaBolt />
                <span>{fmt(g.solve_now_win, { credits: creditsText(winNow, locale) })}</span>
                <span className={`try-chip try-${getTryKey(currentTry)}`}>
                  {getTryLabel(g, currentTry)}
                </span>
              </div>
              <div className="gpl-lives" title={g.lives} ref={livesRef}>
                {Array.from({ length: MAX_ATTEMPTS }, (_, i) => (
                  <span
                    key={i}
                    className={`gpl-life ${i < livesLeft ? "full" : "lost"} ${
                      heartFx && !heartFx.final && heartFx.index === i ? "flying" : ""
                    }`}
                  >
                    {i < livesLeft ? <FaHeart /> : <FaHeartCrack />}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
          <Host
            key={isPhoto ? "photo" : "play"}
            spot={isPhoto ? "photo" : "play"}
            ref={guide}
            // no tips for a step that is already done
            {...(isLocked || isPending ? { hello: null } : null)}
          />
        </div>

        {/* ---------- CHOOSE ---------- */}
        {!isPhoto && (
          <div className="gpl-choose">
            <div className="gpl-options">
              {(currentStage?.options || []).map((opt, optIdx) => {
                const optionState = getOptionState(optIdx);
                return (
                  <button
                    key={`${opt}-${optIdx}`}
                    type="button"
                    disabled={isLocked || submittingChoose}
                    className={`gpl-option ${selectedAnswer === opt ? "selected" : ""} ${optionState}`}
                    style={{ "--i": optIdx }}
                    onClick={() => handleSelect(opt)}
                  >
                    <span className="gpl-option-letter">
                      {optionState === "correct" ? (
                        <FaCheck />
                      ) : optionState === "wrong" ? (
                        <FaXmark />
                      ) : (
                        String.fromCharCode(65 + optIdx)
                      )}
                    </span>
                    <span className="gpl-option-text">{opt}</span>
                  </button>
                );
              })}
            </div>

          </div>
        )}

        {/* ---------- PHOTO ---------- */}
        {isPhoto && (
          <div className="gpl-photo">
            {isPending || currentStatus === "correct" || currentStatus === "failed" ? (
              <div className={`gpl-photo-result ${currentStatus.replace(" ", "-")}`}>
                <SubmittedPhoto
                  key={submittedPhotoUrl || "no-photo"}
                  url={submittedPhotoUrl}
                  stamp={
                    isPending
                      ? g.stamp_review
                      : currentStatus === "correct"
                        ? g.stamp_approved
                        : g.stamp_rejected
                  }
                />
                <div className="gpl-photo-result-text">
                  {isPending ? (
                    <>
                      <span className="gpl-hourglass">
                        <FaHourglassHalf />
                      </span>
                      <h4>{g.pending_review_title}</h4>
                      <p>{g.pending_review_desc}</p>
                    </>
                  ) : currentStatus === "correct" ? (
                    <>
                      <h4>{g.stamp_approved}</h4>
                      <p>{g.photo_approved}</p>
                    </>
                  ) : (
                    <>
                      <h4>{g.stamp_rejected}</h4>
                      <p>{g.photo_failed}</p>
                    </>
                  )}
                </div>
              </div>
            ) : isCompleted ? null : (
              <>
                {attemptsMade > 0 && !feedback ? (
                  <div className="gpl-toast wrong static">
                    <FaRotateRight />
                    <span>
                      {g.photo_rejected} (
                      {fmt(g.photo_next_try, { try: getTryLabel(g, currentTry) })})
                    </span>
                  </div>
                ) : null}

                <p className="gpl-photo-hint">{g.photo_instructions}</p>

                <button
                  type="button"
                  className={`gpl-viewfinder ${photoPreviewUrl ? "has-photo" : ""} ${
                    submittingPhoto ? "scanning" : ""
                  }`}
                  onClick={() => !submittingPhoto && fileInputRef.current?.click()}
                >
                  <span className="vf-corner tl" />
                  <span className="vf-corner tr" />
                  <span className="vf-corner bl" />
                  <span className="vf-corner br" />
                  {photoPreviewUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photoPreviewUrl} alt="Preview" />
                      {!submittingPhoto ? (
                        <span className="vf-retake">
                          <FaRotateRight /> {g.retake}
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <span className="vf-empty">
                      <span className="vf-camera">
                        <FaCamera />
                      </span>
                      <strong>{g.upload_photo}</strong>
                      <small>{g.take_or_upload}</small>
                    </span>
                  )}
                  <span className="vf-scanline" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  hidden
                  onChange={handlePhotoChange}
                />
              </>
            )}
          </div>
        )}

        {/* Feedback toast (hidden when the reveal box below already explains
            the final miss, so two error messages never stack) */}
        {feedbackText ? (
          <div
            key={`${feedback.msg}-${feedback.nextTry ?? ""}`}
            className={`gpl-toast ${feedback.type}`}
            role="status"
          >
            {feedback.type === "correct" ? (
              <FaCheck />
            ) : feedback.type === "wrong" ? (
              <FaRotateRight />
            ) : feedback.type === "pending" ? (
              <FaHourglassHalf />
            ) : (
              <FaXmark />
            )}
            <span>{feedbackText}</span>
            {/* phones: the one over the answers is out of view by now */}
            <Host
              spot={isPhoto ? "photo" : "play"}
              face={feedback.type === "correct" ? "happy" : "neutral"}
              enter={
                feedback.type === "correct" ? "cheer" : feedback.type === "pending" ? "snap" : "startle"
              }
              hello={null}
              lines={null}
            />
          </div>
        ) : null}

        {/* Revealed solution (failed steps only) */}
        {currentReveal ? (
          <div className="gpl-solution">
            <span className="gpl-solution-icon">
              <FaXmark />
            </span>
            <div>
              <h4>{g.stage_solution}</h4>
              {currentReveal.correctAnswer ? (
                <p>
                  <strong>{g.correct_answer_label}</strong> {optionLabel(currentReveal.correctAnswer)}
                </p>
              ) : null}
              {currentReveal.refrenceImg?.url ? (
                <figure>
                  <figcaption>{g.revealed_photo_ref}</figcaption>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={currentReveal.refrenceImg.url} alt="Reference" />
                </figure>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Hint — one compact row. An unused hint stays hidden for the first
            HINT_NUDGE_MS on a step, then slides in (and keeps nudging);
            an already-unlocked hint is always shown. */}
        {stageHint && (shownHint || hintNudge) ? (
          <div
            key={`hint-${stageKey}`}
            className={`gpl-hint ${shownHint ? "unlocked" : "locked"} ${
              !shownHint && !isPaidHint ? "free" : ""
            } ${justUnlocked === stageKey ? "just" : ""} ${hintNudge && !shownHint ? "nudge" : ""}`}
          >
            <span className="gpl-hint-bulb">
              <FaLightbulb />
            </span>

            {shownHint ? (
              <p className="gpl-hint-text">
                {shownHint.text || g.hint_used}
                {shownHint.cost > 0 ? (
                  <span className="gpl-hint-cost">
                    -{shownHint.cost} <CoinIcon />
                  </span>
                ) : null}
              </p>
            ) : (
              <>
                <span className="gpl-hint-label">
                  <strong>
                    {hintNudge ? (isPaidHint ? g.hint_nudge_paid : g.hint_nudge_free) : g.hint_row_title}
                    {!isPaidHint ? (
                      <span className="gpl-hint-free-badge">{g.hint_free_badge}</span>
                    ) : null}
                  </strong>
                  <small>
                    {isPaidHint ? fmt(g.hint_paid_sub, { cost: creditsText(stageHint.cost, locale) }) : g.hint_free_sub}
                  </small>
                </span>
                <button
                  type="button"
                  className="gpl-hint-btn"
                  onClick={handleUnlockHint}
                  disabled={hintLoading || isLocked}
                >
                  {hintLoading ? (
                    <span className="gpl-spinner small" />
                  ) : isPaidHint ? (
                    <FaLock />
                  ) : (
                    <FaEye />
                  )}
                  <span>
                    {hintLoading ? (
                      g.unlocking
                    ) : isPaidHint ? (
                      <>
                        {fmt(g.hint_unlock_for, { cost: stageHint.cost })} <CoinIcon />
                      </>
                    ) : (
                      g.hint_show
                    )}
                  </span>
                </button>
              </>
            )}
            {hintError ? <span className="gpl-hint-error">{g[hintError]}</span> : null}
          </div>
        ) : null}

        {/* Footer nav */}
        <div className="gpl-stage-nav">
          {/* No previous / next step: the button isn't rendered; an invisible
              twin keeps the step count centred */}
          {activeStageIndex > 0 ? (
            <button
              type="button"
              className="gpl-nav-btn"
              onClick={() => goToStep(activeStageIndex - 1)}
            >
              <PrevIcon />
              <span>{g.prev_step}</span>
            </button>
          ) : (
            <span className="gpl-nav-btn is-placeholder" aria-hidden="true">
              <PrevIcon />
              <span>{g.prev_step}</span>
            </span>
          )}
          {/* "Step" centered above the numbers */}
          <span className="gpl-step-count stacked">
            <small>{g.step_label}</small>
            <strong>
              {activeStageIndex + 1} / {stages.length}
            </strong>
          </span>
          {/* Next slot: until the step is done it holds the step's own action
              (check the answer / send the photo); afterwards it moves on */}
          {!canMoveOn && !isPhoto ? (
            <button
              type="button"
              className={`main-button gpl-submit gpl-nav-action ${submittingChoose ? "busy" : ""}`}
              onClick={handleSubmitChoose}
              disabled={!selectedAnswer || submittingChoose}
            >
              {submittingChoose ? <span className="gpl-spinner" /> : <FaCheck />}
              <span>{submittingChoose ? g.validating : g.lock_answer}</span>
            </button>
          ) : !canMoveOn && isPhoto ? (
            <button
              type="button"
              className="main-button gpl-submit gpl-nav-action"
              onClick={handleSubmitPhoto}
              disabled={!selectedPhotoFile || submittingPhoto}
            >
              {submittingPhoto ? <span className="gpl-spinner" /> : <FaCamera />}
              <span>{submittingPhoto ? g.uploading : g.send_photo}</span>
            </button>
          ) : !isLastStep ? (
            <button
              type="button"
              className="gpl-nav-btn next ready"
              onClick={() => goToStep(activeStageIndex + 1)}
            >
              <span>{g.next_step}</span>
              <NextIcon />
            </button>
          ) : (
            <span className="gpl-nav-btn next is-placeholder" aria-hidden="true">
              <span>{g.next_step}</span>
              <NextIcon />
            </span>
          )}
        </div>
      </section>
      </div>

      {/* ================= VICTORY OVERLAY ================= */}
      {victoryOpen && isDefeat ? (
        /* ================= DEFEAT (every step missed) ================= */
        <div className="gpl-victory defeat" role="dialog" aria-modal="true" onClick={() => setVictoryOpen(false)}>
          <div className="gpl-victory-card" onClick={(e) => e.stopPropagation()}>
            <span className="gpl-defeat-ash" aria-hidden="true">
              {Array.from({ length: 14 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    "--k": i,
                    "--size": `${3 + ((i * 3) % 4)}px`,
                    "--dur": `${5 + ((i * 7) % 5) * 0.8}s`,
                  }}
                />
              ))}
            </span>
            <span className="gpl-defeat-medal">
              <Host spot="defeat" />
            </span>
            <h2>{g.defeat_title}</h2>
            <p>{g.defeat_desc}</p>
            <div className="gpl-defeat-score">
              <CoinIcon />
              <strong>0</strong>
              <span>/ {formatCredits(totalCredits)}</span>
              <small>{creditsUnit(userGame?.earnedCredits, locale)}</small>
            </div>
            <div className="gpl-victory-stats">
              <span className="missed">
                <FaXmark /> {stages.length} {g.victory_missed}
              </span>
            </div>
            <p className="gpl-defeat-tip">
              <FaLightbulb /> {g.defeat_tip}
            </p>
            <div className="gpl-victory-actions">
              <button type="button" className="main-button" onClick={() => setVictoryOpen(false)}>
                {g.defeat_review}
              </button>
              <Link href="/games" className="gpl-ghost-btn">
                {g.defeat_other}
              </Link>
            </div>
          </div>
        </div>
      ) : victoryOpen ? (
        <div className="gpl-victory" role="dialog" aria-modal="true" onClick={() => setVictoryOpen(false)}>
          <div className="gpl-victory-card" onClick={(e) => e.stopPropagation()}>
            <span className="gpl-victory-sky" aria-hidden="true">
              <span className="gpl-victory-rays" />
            </span>
            <span className="gpl-victory-trophy">
              <Host spot="victory" />
            </span>
            <h2>{g.congrats_title}</h2>
            <p>{g.congrats_desc}</p>
            <div className="gpl-victory-total">
              <CoinIcon />
              <AnimatedNumber value={userGame?.earnedCredits || 0} from={0} duration={1600} />
              <small>{creditsUnit(userGame?.earnedCredits, locale)}</small>
            </div>
            <Link href="/credits" className="gpl-victory-credits">
              {g.victory_credits}
            </Link>
            <div className="gpl-victory-stats">
              <span>
                <FaCheck /> {solvedCount} {g.victory_solved}
              </span>
              <span>
                <FaXmark /> {stages.length - solvedCount} {g.victory_missed}
              </span>
            </div>
            <div className="gpl-victory-actions">
              <Link href="/games" className="main-button">
                {g.explore_more}
              </Link>
              <button type="button" className="gpl-ghost-btn" onClick={() => setVictoryOpen(false)}>
                {g.review_steps}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

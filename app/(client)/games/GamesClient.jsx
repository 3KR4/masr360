"use client";
import "@/styles/pages/games.css";
import React, { useContext, useState, useEffect, useCallback } from "react";
import Navigations from "@/components/Navigations";
import Pagination from "@/components/settings/Pagination";
import "@/styles/pages/discover.css";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import * as gamesService from "@/services/games/games.service";
import { MdFilterAltOff } from "react-icons/md";
import QuestCard, { QuestCardSkeleton } from "@/components/games/QuestCard";
import QuestsHero from "@/components/games/QuestsHero";
import TombUnsealed from "@/components/games/TombUnsealed";
import CastWelcome from "@/components/games/CastWelcome";
import MainTitle from "@/components/ui/MainTitle";

const OPEN_KEY = "m360-tomb-unsealed"; // shared with TombUnsealed
const readOpen = () => {
  try {
    return JSON.parse(localStorage.getItem(OPEN_KEY)) || {};
  } catch (e) {
    return {};
  }
};

export default function GamesClient() {
  const { screenSize, locale } = useContext(mainContext);
  const t = useTranslate();

  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const limit = 6;

  // The tomb is the way in. First visit: the tomb (it opens, then "Enter").
  // Once someone has walked in, they land straight in the hub.
  const [gate, setGate] = useState(null); // null (not known yet) | "tomb" | "hub"
  const [fresh, setFresh] = useState(false); // just walked in: full greeting
  const [playCrew, setPlayCrew] = useState(false);
  const [flash, setFlash] = useState(null); // { from, stage: "start" | "grow" | "fade" }

  useEffect(() => {
    const entered = !!readOpen().entered;
    setGate(entered ? "hub" : "tomb");
    if (entered) setPlayCrew(true);
  }, []);

  // the light from the door grows from the tomb to the whole screen, then fades on the hub
  const handleEnter = useCallback((rect) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const from = rect
      ? `inset(${rect.top}px ${vw - rect.left - rect.width}px ${vh - rect.top - rect.height}px ${rect.left}px round 40px)`
      : "inset(40% 40% 40% 40% round 40px)";
    setFlash({ from, stage: "start" });
    requestAnimationFrame(() => requestAnimationFrame(() => setFlash((f) => f && { ...f, stage: "grow" })));
    setTimeout(() => {
      setGate("hub");
      setFresh(true);
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      setFlash((f) => f && { ...f, stage: "fade" });
    }, 600);
    setTimeout(() => {
      setFlash(null);
      setPlayCrew(true);
    }, 1400);
  }, []);

  const replayEntrance = () => {
    try {
      localStorage.setItem(OPEN_KEY, JSON.stringify({ ...readOpen(), entered: false }));
    } catch (e) {}
    setPlayCrew(false);
    setFresh(false);
    setGate("tomb");
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  };

  const firstGame = page === 1 && !loading ? games[0] : null;
  const firstGameName =
    firstGame?.translations?.[locale]?.name ||
    firstGame?.translations?.[locale]?.title ||
    firstGame?.name ||
    firstGame?.title ||
    "";

  const fetchGames = useCallback(async () => {
    setLoading(true);
    try {
      const res = await gamesService.getAll("", page, limit, locale);
      setGames(res?.games || []);
      setTotalCount(res?.totalCount || 0);
    } catch (err) {
      console.error("Could not fetch games:", err?.message);
      setGames([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, [page, limit, locale]);

  useEffect(() => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
    } catch {
      window.scrollTo(0, 0);
    }
  }, []);

  useEffect(() => {
    fetchGames();
  }, [fetchGames]);

  const pageCount = Math.max(1, Math.ceil(totalCount / limit));

  const goToPage = ({ selected }) => {
    setPage(selected + 1);
    document.getElementById("quests-grid")?.scrollIntoView({ block: "start" });
  };

  return (
    // until you walk in, only the tomb shows (the hub stays in the page for search engines)
    <div className={`discover games-hub-page ${gate === "hub" ? "" : "hub-locked"}`}>
      {gate === "tomb" && (
        <div className="container tomb-gate-wrap">
          <TombUnsealed gridId="quests-grid" gate onEnter={handleEnter} />
        </div>
      )}
      {gate === null && <div className="tomb-gate-wrap" style={{ minHeight: "100vh" }} />}
      {flash && <div className={`tomb-flash ${flash.stage}`} style={{ "--from": flash.from }} aria-hidden="true" />}

      <div className="title-holder pages container">
        <MainTitle as="h1" eyebrow={t.sectionsTitles?.eyebrows?.games}>
          {t.sectionsTitles.explore_games.mainTitle}
        </MainTitle>
        <p className="sub-title">{t.sectionsTitles.explore_games.subTitle}</p>
      </div>

      <Navigations
        items={[
          {
            name: t.sideNav.games,
            href: "",
          },
        ]}
        container="main"
      />

      {/* the crew, waiting inside the tomb */}
      <div className="container">
        <CastWelcome
          play={gate === "hub" && playCrew}
          fresh={fresh}
          firstGame={firstGame}
          firstGameName={firstGameName}
          gridId="quests-grid"
          onReplay={replayEntrance}
        />
      </div>

      <div className="container">
        <QuestsHero totalCount={totalCount} loading={loading} gridId="quests-grid" />
      </div>

      <div className="container big-holder" id="quests-grid">
        <div className="holder">
          {loading ? (
            <div className="quest-list">
              <QuestCardSkeleton />
              <QuestCardSkeleton />
            </div>
          ) : games.length === 0 ? (
            <div className="no-results-card">
              <div className="icon-wrapper">
                <MdFilterAltOff className="search-off-icon" />
              </div>
              <h3 className="no-results-title">
                {locale === "AR" ? "لا توجد ألعاب مطابقة" : "No Games Found"}
              </h3>
              <p className="no-results-desc">
                {locale === "AR"
                  ? "لا توجد تحديات متاحة حالياً، تابعنا قريباً!"
                  : "No quests are available right now. Check back soon!"}
              </p>
            </div>
          ) : (
            <div className="quest-list">
              {games.map((game) => (
                <QuestCard key={game.id} game={game} />
              ))}
            </div>
          )}

          {pageCount > 1 && (
            <Pagination
              pageCount={pageCount}
              screenSize={screenSize}
              onPageChange={goToPage}
              forcePage={page - 1}
            />
          )}
        </div>
      </div>
    </div>
  );
}

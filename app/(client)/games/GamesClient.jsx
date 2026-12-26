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
import MainTitle from "@/components/ui/MainTitle";

export default function GamesClient() {
  const { screenSize, locale } = useContext(mainContext);
  const t = useTranslate();

  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const limit = 6;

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
    <div className="discover games-hub-page">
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

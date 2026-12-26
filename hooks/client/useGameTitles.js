"use client";
import { useEffect, useState } from "react";
import { getOneRaw } from "@/services/games/games.service";
import { normalizeGame } from "@/services/normalizers/productNormalizer";

// id -> promise of the game (null if it's gone), kept while the site is open
const games = new Map();
const loadGame = (id) => {
  if (!games.has(id)) games.set(id, getOneRaw(id).catch(() => null));
  return games.get(id);
};

/**
 * Titles for a few games known only by id: `getTitle(id)` is null until (or
 * unless) that title is loaded.
 */
export default function useGameTitles(ids, locale) {
  const [loaded, setLoaded] = useState({});
  const key = [...new Set(ids.filter(Boolean))].join(",");

  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    key.split(",").forEach((id) => {
      loadGame(id).then((game) => {
        if (alive && game) setLoaded((prev) => (prev[id] ? prev : { ...prev, [id]: game }));
      });
    });
    return () => {
      alive = false;
    };
  }, [key]);

  return (id) => (loaded[id] ? normalizeGame(loaded[id], locale)?.title || null : null);
}

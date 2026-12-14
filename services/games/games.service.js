import api from "../axios";
import { ENDPOINTS } from "../endpoints";
import { normalizeGame } from "../normalizers/productNormalizer";

const normalizeGamesResponse = (res, lang) => {
  const data = res?.data;
  const toGame = (g) => normalizeGame(g, lang);

  if (Array.isArray(data?.data)) {
    return {
      games: (data.data || []).map(toGame),
      totalCount: data.total || data.count || 0,
    };
  }

  if (Array.isArray(data)) {
    return {
      games: data.map(toGame),
      totalCount: data.length,
    };
  }

  return {  
    games: [],
    totalCount: 0,
  };
};

export const create = (payload) => {
  return api.post(ENDPOINTS.GAMES.CREATE, payload, {
    headers: {
      "Content-Type": payload instanceof FormData ? "multipart/form-data" : "application/json",
    },
  });
};

export const update = (id, payload) => {
  return api.put(ENDPOINTS.GAMES.UPDATE(id), payload, {
    headers: {
      "Content-Type": payload instanceof FormData ? "multipart/form-data" : "application/json",
    },
  });
};

export const remove = (id) => {
  return api.delete(ENDPOINTS.GAMES.DELETE(id));
};

// `lang` only picks which translation the UI shows. It is deliberately NOT sent
// as the API's ?lang filter, which would hide games missing that translation.
export const getAll = async (
  search = "",
  page = 1,
  limit = 10,
  lang = "EN",
  sort = "title,asc",
  minPrice = "",
  maxPrice = ""
) => {
  const res = await api.get(
    ENDPOINTS.GAMES.GET_ALL(search, page, limit, sort, minPrice, maxPrice)
  );
  return normalizeGamesResponse(res, lang);
};

export const getOne = async (id, lang = "EN") => {
  return normalizeGame(await getOneRaw(id), lang);
};

/** The game exactly as the API returns it (base fields + translations) — for the dashboard form. */
export const getOneRaw = async (id) => {
  const res = await api.get(ENDPOINTS.GAMES.GET_ONE(id));
  return res?.data?.data || res?.data;
};

export const removeImage = (imgId, type, typeId) => {
  return api.delete(ENDPOINTS.GAMES.DELETE_IMAGE(imgId, type, typeId));
};

import api from "../axios";
import { ENDPOINTS } from "../endpoints";
import { normalizeUserGame } from "../normalizers/productNormalizer";

/**
 * Start or resume a user game (idempotent, 1 per user per game).
 * @param {string} gameId 
 * @returns {Promise<{ userGame: Object, isNew: boolean }>}
 */
export const startOrResumeGame = async (gameId) => {
  const res = await api.post(ENDPOINTS.USER_GAMES.START, { game: gameId });
  const raw = res?.data?.data || res?.data;
  return {
    userGame: normalizeUserGame(raw),
    isNew: res.status === 201,
    raw,
  };
};

/**
 * Get user progress and revealed answers (reveals only for failed stages).
 * @param {string} userGameId 
 * @returns {Promise<{ userGame: Object, reveals: Object }>}
 */
export const getProgress = async (userGameId) => {
  const res = await api.get(ENDPOINTS.USER_GAMES.GET_PROGRESS(userGameId));
  const raw = res?.data?.data || res?.data;
  const reveals = res?.data?.reveals || {};
  return {
    userGame: normalizeUserGame(raw),
    reveals,
    raw,
  };
};

/**
 * Submit answer for a choose stage.
 * @param {string} userGameId 
 * @param {number} stageIndex 
 * @param {string} answer 
 * @returns {Promise<{ correct: boolean, attempt: number, attemptsLeft: number, earnedCredits: number, status: string, gameStatus: string, correctAnswer?: string }>}
 */
export const submitChooseStage = async (userGameId, stageIndex, answer) => {
  const res = await api.post(
    ENDPOINTS.USER_GAMES.SUBMIT_STAGE(userGameId, stageIndex),
    { answer }
  );
  return res.data;
};

/**
 * Submit a photo file for a photo stage.
 * @param {string} userGameId 
 * @param {number} stageIndex 
 * @param {File|Blob} imageFile 
 * @returns {Promise<{ status: string, attempt: number, attemptsLeft: number, message: string }>}
 */
export const submitPhotoStage = async (userGameId, stageIndex, imageFile) => {
  const formData = new FormData();
  formData.append("image", imageFile);

  const res = await api.post(
    ENDPOINTS.USER_GAMES.SUBMIT_STAGE(userGameId, stageIndex),
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return res.data;
};

/**
 * Unlock hint for a stage (deducts credits if paid).
 * @param {string} userGameId 
 * @param {number} stageIndex 
 * @returns {Promise<{ hint: string, cost: number, creditsBalance: number }>}
 */
export const useHint = async (userGameId, stageIndex) => {
  const res = await api.post(ENDPOINTS.USER_GAMES.HINT(userGameId, stageIndex));
  return res.data;
};

/**
 * Admin: review photo submission (approve/reject).
 * @param {string} userGameId 
 * @param {number} stageIndex 
 * @param {boolean} approved 
 * @returns {Promise<{ message: string, data: Object, status: string }>}
 */
export const reviewPhotoStage = async (userGameId, stageIndex, approved) => {
  const res = await api.patch(
    ENDPOINTS.USER_GAMES.REVIEW_PHOTO(userGameId, stageIndex),
    { approved }
  );
  return res.data;
};

/**
 * Admin: list photo-stage submissions across every player run (newest first).
 * @param {{ status?: "pending_review"|"correct"|"failed"|"in progress", page?: number, limit?: number }} params
 * @returns {Promise<{ data: Array, total: number, page: number, limit: number, totalPages: number }>}
 */
export const getPhotoReviews = async ({ status, page = 1, limit = 10 } = {}) => {
  const params = { page, limit };
  if (status) params.status = status;
  const res = await api.get(ENDPOINTS.USER_GAMES.LIST_REVIEWS, { params });
  const body = res?.data || {};
  return {
    data: Array.isArray(body.data) ? body.data : [],
    total: Number(body.total) || 0,
    page: Number(body.page) || page,
    limit: Number(body.limit) || limit,
    totalPages: Number(body.totalPages) || 0,
  };
};

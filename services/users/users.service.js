import api from "../axios";
import { ENDPOINTS } from "../endpoints";

// the most the API gives at once: it refuses the request above this (or under 5)
const PAGE_SIZE = 20;

/** Admin. Users whose username matches `search`, one page at a time. */
export const searchUsers = async ({ search = "", page = 1, limit = PAGE_SIZE } = {}) => {
  const term = search.trim();
  const res = await api.get(ENDPOINTS.USERS.GET_ALL, {
    params: { page, limit, ...(term ? { search: term } : {}) },
  });
  const body = res.data || {};
  const list = [body.users, body.data?.users, body.data, body].find(Array.isArray) || [];
  return {
    users: list,
    // the API's count is the size of this page, not the total, so a full page
    // is the only sign that there may be more
    hasMore: list.length === limit,
  };
};

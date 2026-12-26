"use client";
import { useCallback, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { readFilters, writeFilters } from "@/utils/listFilters";

/** Puts it in the address bar without asking the server; useSearchParams follows. */
const setAddress = (query) =>
  window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);

/**
 * The filters of a list page live in one place only: the address. There is no
 * copy in state, so the two can never disagree: a link, the back button and a
 * refresh all give the list the address describes.
 *
 * Returns the filters and `change({ stock: "in" })`, which goes back to page 1
 * unless a page is given. With `inGovernorate` the page itself says which
 * governorate it is, so the address doesn't have to.
 */
export default function useListFilters(type, inGovernorate = false) {
  const query = useSearchParams().toString();
  const read = useCallback(
    (params) => ({
      ...readFilters(params, type),
      ...(inGovernorate && { governorateId: null }),
    }),
    [type, inGovernorate],
  );
  const filters = useMemo(() => read(new URLSearchParams(query)), [query, read]);

  const change = useCallback(
    (changes) => {
      // read from the address, not from the last render: two quick changes add up
      const now = new URLSearchParams(window.location.search);
      setAddress(writeFilters(now, { ...read(now), page: 1, ...changes }, type));
    },
    [read, type],
  );

  // an older link, or a value that can't be used: show the address as it is read
  useEffect(() => {
    const clean = writeFilters(new URLSearchParams(query), filters, type);
    if (clean !== query) setAddress(clean);
  }, [query, filters, type]);

  return [filters, change];
}

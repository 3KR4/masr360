"use client";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * false on the server and while React hydrates the server HTML, true right
 * after. Use it for values that only exist in the browser (localStorage,
 * window size…): render the server-safe value first, then the real one, so
 * the hydrated page matches the server HTML exactly.
 */
export default function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

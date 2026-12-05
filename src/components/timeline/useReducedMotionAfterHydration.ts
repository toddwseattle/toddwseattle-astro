import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * framer-motion's `useReducedMotion()`, made safe for server-rendered islands.
 *
 * During SSR there is no `matchMedia`, so `useReducedMotion()` returns `null`
 * and the server renders the full-motion tree. In a browser with reduced motion
 * on, the first client render returns `true` straight away. Branching markup on
 * that value (e.g. omitting the pulse rings) then makes hydration fail, and
 * React throws the server HTML away and re-renders the island from scratch.
 *
 * This reports `false` until the component has hydrated, so the first client
 * render matches the server, then switches to the visitor's real preference.
 */
export function useReducedMotionAfterHydration(): boolean {
  const prefersReducedMotion = useReducedMotion();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return hydrated && prefersReducedMotion === true;
}

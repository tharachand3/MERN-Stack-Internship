import { useSyncExternalStore } from "react";

// Is there room for the player next to the page? The same number is in floor.css and wall.css.
const wide = window.matchMedia("(min-width: 960px)");

const watch = (onChange) => {
  wide.addEventListener("change", onChange);
  return () => wide.removeEventListener("change", onChange);
};

export const useWide = () => useSyncExternalStore(watch, () => wide.matches);

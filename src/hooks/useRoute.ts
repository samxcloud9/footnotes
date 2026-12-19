import { useEffect, useState } from "react";

export type Route =
  | "landing"
  | "year"
  | "discover"
  | "next"
  | "story"
  | "sources"
  | "guide"
  | "trust";
const valid: Route[] = [
  "landing",
  "year",
  "discover",
  "next",
  "story",
  "sources",
  "guide",
  "trust",
];

/** Dependency-free hash router: #/ is the landing page, #/app/<route> are product screens. */
function parse(): Route {
  const m = location.hash.match(/^#\/app\/([a-z]+)/);
  const r = (m?.[1] ?? "landing") as Route;
  return valid.includes(r) ? r : "landing";
}
export const href = (r: Route) => (r === "landing" ? "#/" : `#/app/${r}`);
export function navigate(r: Route) {
  location.hash = href(r);
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(parse);
  useEffect(() => {
    const on = () => {
      setRoute(parse());
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}

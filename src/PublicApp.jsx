import PublicMarket from "./components/PublicMarket.jsx";
import { categoryByPath } from "./lib/seoCategories.js";
// Lightweight entry for the public site (/, /properties, /about, /contact).
// Loaded instead of the whole CRM bundle (App.jsx) so visitors and Google
// only download what the public pages actually need.
import React, { useState, useEffect } from "react";
import { PublicGuidesIndexView, PublicGuideView } from "./components/PublicGuides.jsx";
import { PublicHomeView, PublicPropertiesListView, PublicPropertyDetailView, PublicAboutView, PublicContactView } from "./components/PublicSite.jsx";

export const isPublicPath = (p) => ["/", "/properties", "/about", "/contact", "/guide", "/sarein/prices"].includes(p) || p.startsWith("/properties/") || p.startsWith("/guide/") || !!categoryByPath(p);

export default function PublicApp({ initial = null, initialPath, initialSearch } = {}) {
  const [path, setPath] = useState(() => initialPath ?? window.location.pathname);
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const navigate = (to) => {
    if (initial) { window.location.href = to; return; }
    const p = to.split("?")[0];
    if (!isPublicPath(p)) { window.location.href = to; return; }
    window.history.pushState({}, "", to);
    setPath(p);
    window.scrollTo(0, 0);
  };
  if (path === "/sarein/prices") return <PublicMarket initial={initial} navigate={navigate} />;
  if (path === "/properties" || categoryByPath(path)) return <PublicPropertiesListView key={path + (initialSearch ?? window.location.search)} path={path} search={initialSearch ?? window.location.search} initial={initial} navigate={navigate} />;
  if (path.startsWith("/properties/")) return <PublicPropertyDetailView initial={initial} slug={decodeURIComponent(path.slice("/properties/".length))} navigate={navigate} />;
  if (path === "/guide") return <PublicGuidesIndexView navigate={navigate} />;
  if (path.startsWith("/guide/")) return <PublicGuideView slug={decodeURIComponent(path.slice("/guide/".length))} navigate={navigate} />;
  if (path === "/about") return <PublicAboutView navigate={navigate} />;
  if (path === "/contact") return <PublicContactView navigate={navigate} />;
  return <PublicHomeView initial={initial} navigate={navigate} />;
}

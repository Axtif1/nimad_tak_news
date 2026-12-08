"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { EDITIONS } from "@/lib/format";

const SiteContext = createContext(null);

export function SiteProvider({ initialSite, children }) {
  const [site, setSite] = useState(initialSite);
  const [lang, setLangState] = useState("hi");
  const [theme, setThemeState] = useState("light");
  const [edition, setEditionState] = useState("Khargone");
  const [activeSection, setActiveSection] = useState("home");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const savedLang = localStorage.getItem("nimad_lang");
    if (savedLang === "en" || savedLang === "hi") setLangState(savedLang);

    const savedTheme = localStorage.getItem("nimad_theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setThemeState(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    }

    const savedEdition = localStorage.getItem("nimad_edition");
    if (savedEdition && EDITIONS[savedEdition]) {
      setEditionState(savedEdition);
    }
  }, []);

  const setLang = (nextLang) => {
    setLangState(nextLang);
    localStorage.setItem("nimad_lang", nextLang);
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setThemeState(next);
    localStorage.setItem("nimad_theme", next);
    document.documentElement.setAttribute("data-theme", next);
  };

  const setEdition = (city) => {
    const valid = EDITIONS[city] ? city : "Khargone";
    setEditionState(valid);
    localStorage.setItem("nimad_edition", valid);
    showNotice(`Switched to ${valid} Desk.`);
  };

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => {
      setNotice((curr) => (curr === msg ? "" : curr));
    }, 3200);
  };

  return (
    <SiteContext.Provider
      value={{
        site,
        setSite,
        lang,
        setLang,
        theme,
        toggleTheme,
        edition,
        setEdition,
        activeSection,
        setActiveSection,
        notice,
        showNotice
      }}
    >
      {children}
      {notice ? (
        <div
          className="fixed bottom-5 right-5 z-[300] max-w-[340px] bg-[var(--ink-primary)] text-[var(--bg-paper)] border border-[var(--rule-strong)] px-4 py-3 text-[13px] rounded-none"
          role="status"
          aria-live="polite"
        >
          {notice}
        </div>
      ) : null}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside SiteProvider");
  return ctx;
}

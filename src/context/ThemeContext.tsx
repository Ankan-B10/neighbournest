"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: (e?: React.MouseEvent) => void;
  setTheme: (theme: Theme) => void;
  mounted: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Instantaneous theme switcher:
// Disables CSS transitions on all elements during theme toggle so colors switch in 0ms,
// while preserving the smooth micro-rotation animation on the toggle button (#theme-toggle-btn).
function runWithoutTransitions(fn: () => void) {
  if (typeof window === "undefined") {
    fn();
    return;
  }

  let style = document.getElementById("theme-no-transitions") as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = "theme-no-transitions";
    style.textContent = `
      *:not(#theme-toggle-btn, #theme-toggle-btn *) {
        -webkit-transition: none !important;
        -moz-transition: none !important;
        -o-transition: none !important;
        -ms-transition: none !important;
        transition: none !important;
      }
    `;
    document.head.appendChild(style);
  }

  // Force reflow so transition: none is immediately active
  void window.getComputedStyle(document.body).opacity;

  fn();

  // Force reflow with new theme applied
  void window.getComputedStyle(document.body).opacity;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const existing = document.getElementById("theme-no-transitions");
      if (existing) {
        existing.remove();
      }
    });
  });
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    // Sync on mount after initial hydration is complete
    try {
      const savedTheme = localStorage.getItem("neighbournest_theme") as Theme | null;
      const isDark = document.documentElement.classList.contains("dark");
      if (savedTheme === "dark" || savedTheme === "light") {
        setThemeState(savedTheme);
        applyTheme(savedTheme);
      } else if (isDark) {
        setThemeState("dark");
      } else {
        const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        const initialTheme: Theme = systemPrefersDark ? "dark" : "light";
        setThemeState(initialTheme);
        applyTheme(initialTheme);
      }
    } catch {}

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (e: MediaQueryListEvent) => {
      const savedTheme = localStorage.getItem("neighbournest_theme");
      if (!savedTheme) {
        const newTheme: Theme = e.matches ? "dark" : "light";
        setTheme(newTheme);
      }
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const applyTheme = (nextTheme: Theme) => {
    const root = document.documentElement;
    if (nextTheme === "dark") {
      root.classList.add("dark");
      root.setAttribute("data-theme", "dark");
      root.style.colorScheme = "dark";
    } else {
      root.classList.remove("dark");
      root.setAttribute("data-theme", "light");
      root.style.colorScheme = "light";
    }
  };

  const setTheme = (nextTheme: Theme) => {
    runWithoutTransitions(() => {
      applyTheme(nextTheme);
      setThemeState(nextTheme);
    });
    try {
      localStorage.setItem("neighbournest_theme", nextTheme);
    } catch {}
  };

  const toggleTheme = () => {
    // Determine target theme directly from current DOM class to guarantee 100% precision
    const isCurrentlyDark = document.documentElement.classList.contains("dark");
    const nextTheme: Theme = isCurrentlyDark ? "light" : "dark";

    runWithoutTransitions(() => {
      applyTheme(nextTheme);
      setThemeState(nextTheme);
    });

    try {
      localStorage.setItem("neighbournest_theme", nextTheme);
    } catch {}
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme, mounted }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}

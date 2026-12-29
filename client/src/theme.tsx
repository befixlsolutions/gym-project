import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export const themes = ["day", "night"] as const;
export type ThemeName = (typeof themes)[number];

const ThemeContext = createContext<{ theme: ThemeName; setTheme: (theme: ThemeName) => void }>({
  theme: "day",
  setTheme: () => undefined,
});

function storedTheme(): ThemeName {
  return localStorage.getItem("aaroh_theme") === "night" ? "night" : "day";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeName>(storedTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("aaroh_theme", theme);
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

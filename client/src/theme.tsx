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

const labels: Record<ThemeName, { en: string; hi: string }> = {
  day: { en: "Light", hi: "लाइट" },
  night: { en: "Dark", hi: "डार्क" },
};

export function ThemeButton({ locale }: { locale: "en" | "hi" }) {
  const { theme, setTheme } = useTheme();
  return (
    <div className="flex shrink-0 rounded-full border border-line bg-panel p-0.5 text-sm" role="group" aria-label={locale === "hi" ? "थीम" : "Theme"}>
      {themes.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={theme === option}
          onClick={() => setTheme(option)}
          className={`rounded-full px-3 py-1 ${theme === option ? "bg-lime text-ink" : "text-mist"}`}
        >
          {labels[option][locale]}
        </button>
      ))}
    </div>
  );
}

import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import { HeaderCluster } from "./HeaderTools";

const links = [
  ["/app", "nav.today"],
  ["/studio", "nav.studio"],
  ["/exercises", "nav.library"],
  ["/plan", "nav.plan"],
  ["/coach", "nav.coach"],
  ["/train", "nav.train"],
  ["/progress", "nav.progress"],
] as const;

const pageVariants = {
  initial: { opacity: 0, y: 14 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, damping: 28, stiffness: 260, mass: 0.8 },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.15, ease: "easeIn" as const },
  },
};

export function Shell() {
  const { t } = useTranslation();
  const location = useLocation();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line/80 bg-moss/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <NavLink to="/app" className="font-display text-2xl tracking-tight">{t("brand")}</NavLink>
          <nav className="flex flex-1 gap-1 overflow-x-auto text-sm">
            {links.map(([to, key]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `relative rounded-full px-3 py-1.5 whitespace-nowrap transition-colors ${isActive ? "text-ink" : "text-mist hover:text-oxide"}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="nav-pill"
                        className="absolute inset-0 rounded-full bg-lime"
                        transition={{ type: "spring", bounce: 0.25, duration: 0.4 }}
                      />
                    )}
                    <span className="relative z-10">{t(key)}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <HeaderCluster />
        </div>
      </header>
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={location.pathname}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="mx-auto max-w-6xl px-4 py-8"
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>
      <footer className="mx-auto max-w-6xl px-4 pb-10 text-sm text-mist">{t("disclaimer")}</footer>
    </div>
  );
}

export function Choice({
  active,
  title,
  body,
  onClick,
}: {
  active: boolean;
  title: string;
  body?: string;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", damping: 25, stiffness: 400 }}
      className={`rounded-2xl border px-4 py-3 text-left ${active ? "border-lime bg-lime text-ink" : "border-line bg-panel hover:border-mist"}`}
    >
      <div className="font-medium">{title}</div>
      {body ? <div className={`mt-1 text-sm ${active ? "text-ink/80" : "text-mist"}`}>{body}</div> : null}
    </motion.button>
  );
}

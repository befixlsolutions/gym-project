import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { useAuth } from "./auth";
import { Shell } from "./components/Shell";
import { AuthPage } from "./pages/AuthPage";
import { CoachPage } from "./pages/CoachPage";
import { Dashboard } from "./pages/Dashboard";
import { ExercisePage } from "./pages/ExercisePage";
import { ExplorePage } from "./pages/ExplorePage";
import { FoodPage } from "./pages/FoodPage";
import { Landing } from "./pages/Landing";
import { Library } from "./pages/Library";
import { PlanPage } from "./pages/PlanPage";
import { ProgressPage } from "./pages/ProgressPage";
import { Quiz } from "./pages/Quiz";
import { TrainPage } from "./pages/TrainPage";

function Member({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const { t } = useTranslation();
  const { pathname } = useLocation();
  if (session === undefined) return <p className="p-8 text-muted">{t("loading")}</p>;
  if (session === null) return <Navigate to="/login" replace state={{ from: pathname }} />;
  return children;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/quiz" element={<Member><Quiz /></Member>} />
      <Route path="/train" element={<Member><TrainPage /></Member>} />
      <Route element={<Shell />}>
        <Route path="/exercises" element={<Library />} />
        <Route path="/exercises/:slug" element={<ExercisePage />} />
        <Route path="/explore/:id" element={<ExplorePage />} />
        <Route path="/app" element={<Member><Dashboard /></Member>} />
        <Route path="/plan" element={<Member><PlanPage /></Member>} />
        <Route path="/coach" element={<Member><CoachPage /></Member>} />
        <Route path="/food" element={<Member><FoodPage /></Member>} />
        <Route path="/progress" element={<Member><ProgressPage /></Member>} />
      </Route>
      <Route path="/studio" element={<Navigate to="/exercises" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

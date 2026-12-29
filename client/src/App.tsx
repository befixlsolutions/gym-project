import { Navigate, Route, Routes } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "./auth";
import { Shell } from "./components/Shell";
import { AuthPage } from "./pages/AuthPage";
import { Dashboard } from "./pages/Dashboard";
import { ExercisePage } from "./pages/ExercisePage";
import { ExplorePage } from "./pages/ExplorePage";
import { Landing } from "./pages/Landing";
import { Library } from "./pages/Library";
import { PlanPage } from "./pages/PlanPage";
import { ProgressPage } from "./pages/ProgressPage";
import { CoachPage } from "./pages/CoachPage";
import { Quiz } from "./pages/Quiz";
import { StudioPage } from "./pages/StudioPage";
import { TrainPage } from "./pages/TrainPage";

function RequireAuth() {
  const { session } = useAuth();
  const { t } = useTranslation();
  if (session === undefined) return <p className="p-8 text-mist">{t("loading")}</p>;
  if (session === null) return <Navigate to="/login" replace />;
  return <Shell />;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/explore/:id" element={<ExplorePage />} />
      <Route path="/exercises" element={<Library />} />
      <Route path="/exercises/:slug" element={<ExercisePage />} />
      <Route element={<RequireAuth />}>
        <Route path="/app" element={<Dashboard />} />
        <Route path="/studio" element={<StudioPage />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/plan" element={<PlanPage />} />
        <Route path="/coach" element={<CoachPage />} />
        <Route path="/train" element={<TrainPage />} />
        <Route path="/progress" element={<ProgressPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

import { useTranslation } from "react-i18next";
import { ExerciseCatalog } from "../components/ExerciseCatalog";

export function StudioPage() {
  const { t } = useTranslation();
  return (
    <div>
      <h1 className="font-display text-5xl">{t("nav.studio")}</h1>
      <p className="mt-2 max-w-2xl text-mist">{t("studio.lede")}</p>
      <div className="mt-8">
        <ExerciseCatalog embedded />
      </div>
    </div>
  );
}

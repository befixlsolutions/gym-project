import "dotenv/config";
import app from "./app.js";
import { loadCatalog } from "./catalog.js";

const port = Number(process.env.PORT ?? 4000);

app.listen(port, () => {
  console.log(`Aaroh API on http://localhost:${port}`);
  void loadCatalog().catch((error: unknown) => console.error("ExerciseDB preload failed", error));
});

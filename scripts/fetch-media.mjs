/**
 * Downloads the free RepDB exercise art into client/public/repdb before a build.
 * The licence allows the art inside this app with a visible credit, but not republishing it as a dataset,
 * so the files are fetched at build time and never committed. See THIRD_PARTY.md.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const COMMIT = "15c0273dafab3c84e13dd879d48668c3ad950c68";
const SOURCE = `https://codeload.github.com/RepDB/exercise-dataset/tar.gz/${COMMIT}`;
const target = path.resolve(import.meta.dirname, "../client/public/repdb");
const stamp = path.join(target, "version.txt");
const optional = process.argv.includes("--optional");

const title = (value) => value.replaceAll("_", " ");

async function run() {
  if (existsSync(stamp) && readFileSync(stamp, "utf8").trim() === COMMIT) return;
  console.log("Fetching exercise art from RepDB");
  const work = mkdtempSync(path.join(tmpdir(), "aaroh-repdb-"));
  try {
    const response = await fetch(SOURCE);
    if (!response.ok) throw new Error(`RepDB answered ${response.status}`);
    writeFileSync(path.join(work, "repdb.tgz"), Buffer.from(await response.arrayBuffer()));
    execFileSync("tar", ["-xzf", "repdb.tgz"], { cwd: work });
    const root = path.join(work, readdirSync(work).find((name) => name.startsWith("exercise-dataset")));
    const data = JSON.parse(readFileSync(path.join(root, "exercises.json"), "utf8"));

    rmSync(target, { recursive: true, force: true });
    mkdirSync(path.join(target, "img"), { recursive: true });
    const moves = [];
    for (const item of data.exercises) {
      const flat = item.images?.flat ?? {};
      const start = flat.start ?? flat.main;
      if (!start) continue;
      const files = [start, flat.peak].filter(Boolean);
      files.forEach((file) => copyFileSync(path.join(root, file), path.join(target, "img", path.basename(file))));
      moves.push({
        id: item.id,
        name: item.name_en,
        about: item.description_en ?? "",
        kind: item.category,
        level: item.difficulty,
        body: title(item.body_part ?? ""),
        gear: title(item.equipment ?? "bodyweight"),
        primary: (item.primary_muscles ?? []).map(title),
        secondary: (item.secondary_muscles ?? []).map(title),
        steps: item.instructions_en ?? [],
        tips: item.tips_en ?? [],
        start: path.basename(start),
        peak: flat.peak ? path.basename(flat.peak) : null,
      });
    }
    writeFileSync(path.join(target, "moves.json"), JSON.stringify(moves));
    copyFileSync(path.join(root, "LICENSE-DATA.md"), path.join(target, "LICENSE-DATA.md"));
    writeFileSync(stamp, `${COMMIT}\n`);
    console.log(`RepDB ready: ${moves.length} moves`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

try {
  await run();
} catch (error) {
  if (!optional) throw error;
  console.warn(`Exercise art was not downloaded (${error.message}). The app still runs with its own 30 animated moves.`);
}

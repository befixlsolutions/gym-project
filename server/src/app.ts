import "dotenv/config";
import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { z } from "zod";
import { buildPlan } from "../../shared/plan.js";
import { exerciseBySlug, exercises } from "../../shared/exercises.js";
import type { Profile, QuizAnswers, TrainingPlan } from "../../shared/types.js";
import { coachBrief } from "../../shared/coach.js";
import { clearSession, limited, requireUser, setSession, type Authed } from "./auth.js";
import { billing, hasCoach } from "./billing.js";
import { getDb } from "./db.js";

const origin = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";

const quizSchema = z.object({
  goal: z.enum(["fat_loss", "muscle", "strength", "general"]),
  daysPerWeek: z.union([z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]),
  sessionMinutes: z.union([z.literal(30), z.literal(45), z.literal(60)]),
  equipment: z.enum(["full_gym", "dumbbells", "bodyweight"]),
  experience: z.enum(["beginner", "intermediate"]),
  limitations: z.array(z.enum(["knees", "shoulders", "lowerBack", "wrists"])).max(4),
  sex: z.enum(["female", "male", "unspecified"]),
  age: z.number().int().min(16).max(90),
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(35).max(250),
  locale: z.enum(["en", "hi"]),
});

async function readProfile(userId: string): Promise<Profile | null> {
  const db = await getDb();
  const row = await db.collection("profiles").findOne({ userId });
  if (!row) return null;
  return { ...(row.quiz as QuizAnswers), updatedAt: row.updatedAt as string };
}

async function readPlan(userId: string): Promise<TrainingPlan | null> {
  const db = await getDb();
  const row = await db.collection("plans").findOne({ userId });
  return row ? (row.plan as TrainingPlan) : null;
}

const app = express();

app.use(cors({ origin, credentials: true }));
app.use(express.json({
  limit: "200kb",
  /* Razorpay signs the exact bytes it sends, so keep them for the webhook. */
  verify: (req, _res, bytes) => {
    if (req.url?.startsWith("/api/billing/webhook")) (req as typeof req & { rawBody?: Buffer }).rawBody = bytes;
  },
}));
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/billing", billing);

app.post("/api/auth/register", async (req, res, next) => {
  try {
    if (limited(req.ip ?? "local")) {
      res.status(429).json({ error: "rate_limited" });
      return;
    }
    const parsed = z.object({
      name: z.string().trim().min(2).max(40),
      email: z.string().trim().email().max(120),
      password: z.string().min(8).max(72),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "invalid_body" });
      return;
    }
    const email = parsed.data.email.toLowerCase();
    const db = await getDb();
    const existing = await db.collection("users").findOne({ email });
    if (existing) {
      res.status(409).json({ error: "email_taken" });
      return;
    }
    const id = crypto.randomUUID();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await db.collection("users").insertOne({
      _id: id as any,
      name: parsed.data.name,
      email,
      passwordHash: bcrypt.hashSync(parsed.data.password, 10),
      createdAt: new Date().toISOString(),
    });
    setSession(res, id);
    res.status(201).json({ user: { id, name: parsed.data.name, email } });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    if (limited(`${req.ip ?? "local"}:login`)) {
      res.status(429).json({ error: "rate_limited" });
      return;
    }
    const parsed = z.object({
      email: z.string().trim().email(),
      password: z.string().min(1).max(72),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "bad_login" });
      return;
    }
    const db = await getDb();
    const row = await db.collection("users").findOne({ email: parsed.data.email.toLowerCase() }) as
      | { _id: string; name: string; email: string; passwordHash: string }
      | null;
    if (!row || !bcrypt.compareSync(parsed.data.password, row.passwordHash)) {
      res.status(401).json({ error: "bad_login" });
      return;
    }
    setSession(res, row._id);
    res.json({ user: { id: row._id, name: row.name, email: row.email } });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/logout", (_req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

app.get("/api/auth/me", requireUser, async (req, res, next) => {
  try {
    const userId = (req as Authed).userId;
    const db = await getDb();
    const user = await db.collection("users").findOne({ _id: userId as any }) as
      | { _id: string; name: string; email: string }
      | null;
    if (!user) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    const [profile, plan, subRow] = await Promise.all([readProfile(userId), readPlan(userId), db.collection("subscriptions").findOne({ userId })]);
    const subscription = subRow ? { plan: subRow.plan, active: subRow.active, startedAt: subRow.startedAt, nextPaymentOn: subRow.nextPaymentOn, ...(subRow.cancelledAt ? { cancelledAt: subRow.cancelledAt } : {}) } : null;
    res.json({ user: { id: user._id, name: user.name, email: user.email }, profile, plan, subscription });
  } catch (error) {
    next(error);
  }
});

app.put("/api/profile", requireUser, async (req, res, next) => {
  try {
    const parsed = quizSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "invalid_body" });
      return;
    }
    const userId = (req as Authed).userId;
    const now = new Date().toISOString();
    const plan = buildPlan(parsed.data);
    const today = now.slice(0, 10);
    const db = await getDb();
    await Promise.all([
      db.collection("profiles").updateOne(
        { userId },
        { $set: { quiz: parsed.data, updatedAt: now } },
        { upsert: true },
      ),
      db.collection("plans").updateOne(
        { userId },
        { $set: { plan, createdAt: now } },
        { upsert: true },
      ),
      db.collection("weightLogs").insertOne({
        _id: crypto.randomUUID() as any,
        userId,
        weightKg: parsed.data.weightKg,
        loggedOn: today,
        createdAt: now,
      }),
    ]);
    res.json({ profile: { ...parsed.data, updatedAt: now }, plan });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/profile/locale", requireUser, async (req, res, next) => {
  try {
    const parsed = z.object({ locale: z.enum(["en", "hi"]) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "invalid_body" });
      return;
    }
    const userId = (req as Authed).userId;
    const profile = await readProfile(userId);
    if (profile) {
      const { updatedAt: _ignored, ...quiz } = { ...profile, locale: parsed.data.locale };
      const db = await getDb();
      await db.collection("profiles").updateOne(
        { userId },
        { $set: { quiz, updatedAt: new Date().toISOString() } },
      );
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.get("/api/coach", requireUser, async (req, res, next) => {
  try {
    const userId = (req as Authed).userId;
    const [profile, plan, access] = await Promise.all([readProfile(userId), readPlan(userId), hasCoach(userId)]);
    if (!profile || !plan) {
      res.status(404).json({ error: "no_plan" });
      return;
    }
    const brief = coachBrief(plan, profile, req.query.locale === "hi" ? "hi" : "en");
    /* The first day is free to read. The rest stays on the server until it is paid for. */
    res.json(access ? { ...brief, locked: 0 } : { ...brief, days: brief.days.slice(0, 1), locked: brief.days.length - 1 });
  } catch (error) {
    next(error);
  }
});

app.get("/api/exercises", (_req, res) => {
  res.json({ exercises });
});

app.get("/api/exercises/:slug", (req, res) => {
  const exercise = exerciseBySlug[req.params.slug];
  if (!exercise) {
    res.status(404).json({ error: "not_found" });
    return;
  }
  res.json({ exercise });
});

const logSchema = z.object({
  performedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dayLabel: z.string().min(1).max(40),
  entries: z.array(z.object({
    slug: z.string(),
    sets: z.array(z.object({
      weightKg: z.number().min(0).max(500).nullable(),
      reps: z.number().int().min(0).max(100),
    })).min(1).max(8),
  })).min(1).max(12),
  durationSec: z.number().int().min(0).max(6 * 60 * 60).optional(),
});

app.post("/api/workouts", requireUser, async (req, res, next) => {
  try {
    const parsed = logSchema.safeParse(req.body);
    if (!parsed.success || parsed.data.entries.some((entry) => !exerciseBySlug[entry.slug])) {
      res.status(400).json({ error: "invalid_body" });
      return;
    }
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const db = await getDb();
    await db.collection("workoutLogs").insertOne({
      _id: id as any,
      userId: (req as Authed).userId,
      performedOn: parsed.data.performedOn,
      dayLabel: parsed.data.dayLabel,
      entries: parsed.data.entries,
      createdAt,
      ...(parsed.data.durationSec === undefined ? {} : { durationSec: parsed.data.durationSec }),
    });
    res.status(201).json({ id, createdAt });
  } catch (error) {
    next(error);
  }
});

app.get("/api/workouts", requireUser, async (req, res, next) => {
  try {
    const db = await getDb();
    const rows = await db.collection("workoutLogs")
      .find({ userId: (req as Authed).userId })
      .sort({ performedOn: -1, createdAt: -1 })
      .limit(120)
      .toArray() as unknown as { _id: string; performedOn: string; dayLabel: string; entries: unknown[]; createdAt: string; durationSec?: number }[];
    res.json({
      workouts: rows.map((row) => ({
        id: row._id,
        performedOn: row.performedOn,
        dayLabel: row.dayLabel,
        entries: row.entries,
        createdAt: row.createdAt,
        durationSec: row.durationSec,
      })),
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/weights", requireUser, async (req, res, next) => {
  try {
    const parsed = z.object({
      weightKg: z.number().min(35).max(250),
      loggedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "invalid_body" });
      return;
    }
    const userId = (req as Authed).userId;
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const db = await getDb();
    await db.collection("weightLogs").insertOne({
      _id: id as any,
      userId,
      weightKg: parsed.data.weightKg,
      loggedOn: parsed.data.loggedOn,
      createdAt: now,
    });
    const profile = await readProfile(userId);
    if (profile) {
      const { updatedAt: _ignored, ...quiz } = { ...profile, weightKg: parsed.data.weightKg };
      const plan = buildPlan(quiz);
      await Promise.all([
        db.collection("profiles").updateOne({ userId }, { $set: { quiz, updatedAt: now } }),
        db.collection("plans").updateOne({ userId }, { $set: { plan, createdAt: now } }),
      ]);
    }
    res.status(201).json({ id });
  } catch (error) {
    next(error);
  }
});

app.get("/api/weights", requireUser, async (req, res, next) => {
  try {
    const db = await getDb();
    const rows = await db.collection("weightLogs")
      .find({ userId: (req as Authed).userId })
      .sort({ loggedOn: -1, createdAt: -1 })
      .limit(60)
      .toArray() as unknown as { _id: string; weightKg: number; loggedOn: string }[];
    /* Newest 60, handed back oldest first for the chart. */
    res.json({
      weights: rows.reverse().map((row) => ({ id: row._id, weightKg: row.weightKg, loggedOn: row.loggedOn })),
    });
  } catch (error) {
    next(error);
  }
});

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const foodDaySchema = z.object({
  items: z.array(z.object({
    key: z.string().min(1).max(60),
    foodId: z.string().max(60).optional(),
    name: z.string().trim().min(1).max(60),
    qty: z.number().min(0.5).max(50),
    proteinG: z.number().min(0).max(300),
    kcal: z.number().min(0).max(5000),
  })).max(60),
});

app.get("/api/food/:date", requireUser, async (req, res, next) => {
  try {
    const date = dateSchema.safeParse(req.params.date);
    if (!date.success) {
      res.status(400).json({ error: "invalid_body" });
      return;
    }
    const db = await getDb();
    const row = await db.collection("foodDays").findOne({ userId: (req as Authed).userId, eatenOn: date.data });
    res.json({ items: row?.items ?? [] });
  } catch (error) {
    next(error);
  }
});

app.put("/api/food/:date", requireUser, async (req, res, next) => {
  try {
    const date = dateSchema.safeParse(req.params.date);
    const parsed = foodDaySchema.safeParse(req.body);
    if (!date.success || !parsed.success) {
      res.status(400).json({ error: "invalid_body" });
      return;
    }
    const db = await getDb();
    await db.collection("foodDays").updateOne(
      { userId: (req as Authed).userId, eatenOn: date.data },
      { $set: { items: parsed.data.items, updatedAt: new Date().toISOString() } },
      { upsert: true },
    );
    res.json({ items: parsed.data.items });
  } catch (error) {
    next(error);
  }
});

function nextPaymentDate(from: Date): string {
  const d = new Date(from);
  d.setMonth(d.getMonth() + 1);
  return d.toISOString().slice(0, 10);
}

app.get("/api/subscription", requireUser, async (req, res, next) => {
  try {
    const db = await getDb();
    const row = await db.collection("subscriptions").findOne({ userId: (req as Authed).userId });
    if (!row) { res.json({ subscription: null }); return; }
    res.json({
      subscription: {
        plan: row.plan,
        active: row.active,
        startedAt: row.startedAt,
        nextPaymentOn: row.nextPaymentOn,
        ...(row.cancelledAt ? { cancelledAt: row.cancelledAt } : {}),
      },
    });
  } catch (error) { next(error); }
});

app.post("/api/subscribe", requireUser, async (req, res, next) => {
  try {
    const parsed = z.object({ plan: z.literal("coach"), method: z.enum(["upi", "card"]) }).safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "invalid_body" }); return; }
    const userId = (req as Authed).userId;
    const now = new Date();
    const sub = {
      plan: parsed.data.plan,
      active: true,
      startedAt: now.toISOString(),
      nextPaymentOn: nextPaymentDate(now),
    };
    const db = await getDb();
    await db.collection("subscriptions").updateOne(
      { userId },
      { $set: { userId, ...sub } },
      { upsert: true },
    );
    res.status(201).json({ subscription: sub });
  } catch (error) { next(error); }
});

app.delete("/api/subscription", requireUser, async (req, res, next) => {
  try {
    const userId = (req as Authed).userId;
    const db = await getDb();
    const row = await db.collection("subscriptions").findOne({ userId });
    if (!row || !row.active) { res.status(404).json({ error: "not_found" }); return; }
    const cancelledAt = new Date().toISOString();
    await db.collection("subscriptions").updateOne({ userId }, { $set: { active: false, cancelledAt } });
    res.json({ cancelledAt, paidUntil: row.nextPaymentOn });
  } catch (error) { next(error); }
});

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(error);
  res.status(500).json({ error: "server" });
});

export default app;

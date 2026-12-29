import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { canCancel, canSubscribe, currentSub, noMembership, type BillingState, type Sub } from "../../shared/billing.js";
import { limited, readUserId, requireUser, type Authed } from "./auth.js";
import { getDb } from "./db.js";
import {
  cancelSub, createSub, fetchSub, keyId, live, mode, paymentIsGenuine, planId, planIsRight, RazorpayError, webhookIsGenuine,
  type RazorpaySub,
} from "./razorpay.js";

type Row = Sub & {
  _id: string;
  userId: string;
  planId: string;
  expireBy: number | null;
  /** Test and live subscriptions never mix, so a test payment cannot open Coach on the live site. */
  live: boolean;
  /** When we asked Razorpay, in milliseconds. An older answer never overwrites a newer one. */
  seenAt: number;
};

const HOUR = 60 * 60;
const seconds = () => Math.floor(Date.now() / 1000);

const isDuplicate = (error: unknown) => (error as { code?: number }).code === 11000;

async function table() {
  return (await getDb()).collection<Row>("subscriptions");
}

async function save(userId: string, entity: RazorpaySub, seenAt: number, extra: Partial<Pick<Row, "stopsAt">> = {}): Promise<void> {
  const rows = await table();
  const before = await rows.findOne({ _id: entity.id });
  const ended = entity.status === "cancelled" || entity.status === "completed";
  /* A cancelled subscription can carry the dates of a month nobody paid for, so trust what we saw while it was active. */
  const paidUntil = entity.status === "active"
    ? entity.current_end
    : before?.paidUntil ?? (ended && entity.paid_count > 0 ? entity.current_end : null);
  const fields: Omit<Row, "_id"> = {
    userId,
    planId: entity.plan_id,
    status: entity.status,
    createdAt: entity.created_at,
    currentEnd: entity.current_end,
    chargeAt: entity.charge_at,
    expireBy: entity.expire_by,
    approvedAt: before?.approvedAt ?? null,
    stopsAt: before?.stopsAt ?? null,
    paidUntil,
    live,
    seenAt,
    ...extra,
  };
  try {
    await rows.updateOne({ _id: entity.id, seenAt: { $lte: seenAt } }, { $set: fields }, { upsert: true });
  } catch (error) {
    /* A newer answer is already stored. */
    if (!isDuplicate(error)) throw error;
  }
}

function isStale(row: Row): boolean {
  const age = (Date.now() - row.seenAt) / 1000;
  switch (row.status) {
    case "cancelled":
    case "completed":
    case "expired":
      return false;
    case "created":
      return age > 10;
    case "active":
      return age > 6 * HOUR || (age > 60 && row.currentEnd != null && seconds() > row.currentEnd);
    default:
      return age > 60;
  }
}

/** Stored rows, asking Razorpay again where they may be out of date. A missed webhook then only costs a little time. */
async function readRows(userId: string, fresh = false): Promise<Row[]> {
  const rows = await table();
  const mine = { userId, live };
  const stored = await rows.find(mine).toArray();
  const old = stored.filter((row) => isStale(row) || (fresh && !["cancelled", "completed", "expired"].includes(row.status)));
  if (old.length === 0) return stored;
  await Promise.all(old.map(async (row) => {
    const seenAt = Date.now();
    try {
      await save(userId, await fetchSub(row._id), seenAt);
    } catch (error) {
      if (fresh) throw error;
      console.error(`Could not refresh ${row._id}`, error);
    }
  }));
  return rows.find(mine).toArray();
}

export async function hasCoach(userId: string): Promise<boolean> {
  if (mode === "off") return true;
  return currentSub(await readRows(userId), seconds())?.membership.access ?? false;
}

async function stateFor(userId: string | null): Promise<BillingState> {
  if (mode === "off") return { ...noMembership, access: true, mode, open: false };
  const [open, rows] = await Promise.all([planIsRight(), userId ? readRows(userId) : []]);
  return { ...(currentSub(rows, seconds())?.membership ?? noMembership), mode, open };
}

/** One billing change at a time for each person, so two quick taps cannot start two subscriptions. */
async function alone(userId: string, res: Response, work: () => Promise<void>): Promise<void> {
  const locks = (await getDb()).collection<{ _id: string; until: number }>("billingLocks");
  await locks.deleteOne({ _id: userId, until: { $lt: Date.now() } });
  try {
    await locks.insertOne({ _id: userId, until: Date.now() + 30_000 });
  } catch (error) {
    if (!isDuplicate(error)) throw error;
    res.status(409).json({ error: "billing_busy" });
    return;
  }
  try {
    await work();
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: "billing_failed" });
  } finally {
    await locks.deleteOne({ _id: userId });
  }
}

export const billing = Router();

billing.get("/", async (req, res) => {
  res.json(await stateFor(readUserId(req)));
});

billing.post("/subscribe", requireUser, async (req, res) => {
  const { userId } = req as Authed;
  if (limited(`${userId}:subscribe`)) {
    res.status(429).json({ error: "rate_limited" });
    return;
  }
  if (!(await planIsRight())) {
    res.status(503).json({ error: "billing_closed" });
    return;
  }
  await alone(userId, res, async () => {
    const rows = await readRows(userId, true);
    if (!canSubscribe(currentSub(rows, seconds())?.membership.standing ?? "none")) {
      res.status(409).json({ error: "already_subscribed" });
      return;
    }
    /* A stopped subscription can wake up again if its payment method recovers. End it before starting another. */
    for (const row of rows.filter((entry) => entry.status === "halted")) {
      const seenAt = Date.now();
      await save(userId, await cancelSub(row._id, false), seenAt);
    }
    const waiting = rows.find((row) => row.status === "created" && !row.approvedAt && row.planId === planId && (row.expireBy ?? 0) > seconds() + HOUR);
    let id = waiting?._id;
    if (!id) {
      const seenAt = Date.now();
      const entity = await createSub(userId, seconds() + 24 * HOUR);
      await save(userId, entity, seenAt);
      id = entity.id;
    }
    res.status(201).json({ subscriptionId: id, keyId });
  });
});

const receipt = z.object({
  subscriptionId: z.string().max(60),
  paymentId: z.string().max(60),
  signature: z.string().max(200),
});

billing.post("/verify", requireUser, async (req, res) => {
  const { userId } = req as Authed;
  const parsed = receipt.safeParse(req.body);
  const row = parsed.success && mode !== "off" ? await (await table()).findOne({ _id: parsed.data.subscriptionId, userId, live }) : null;
  if (!parsed.success || !row || !paymentIsGenuine(row._id, parsed.data.paymentId, parsed.data.signature)) {
    res.status(400).json({ error: "bad_payment" });
    return;
  }
  if (!row.approvedAt) await (await table()).updateOne({ _id: row._id }, { $set: { approvedAt: seconds() } });
  try {
    const seenAt = Date.now();
    await save(userId, await fetchSub(row._id), seenAt);
  } catch (error) {
    /* The signature already proves the payment. The webhook brings the rest. */
    console.error(error);
  }
  res.json(await stateFor(userId));
});

billing.post("/cancel", requireUser, async (req, res) => {
  const { userId } = req as Authed;
  if (mode === "off") {
    res.status(503).json({ error: "billing_closed" });
    return;
  }
  await alone(userId, res, async () => {
    const current = currentSub(await readRows(userId, true), seconds());
    if (!current || !canCancel(current.membership.standing)) {
      res.status(409).json({ error: "nothing_to_cancel" });
      return;
    }
    /* Paid months run to their end. Without a paid month running, Razorpay only allows an immediate stop. */
    const atEnd = current.sub.status === "active";
    const seenAt = Date.now();
    await save(userId, await cancelSub(current.sub._id, atEnd), seenAt, atEnd ? { stopsAt: current.sub.currentEnd } : {});
    res.json(await stateFor(userId));
  });
});

/**
 * Razorpay calls this when a payment lands, fails, or the person cancels in their UPI app.
 * Events can arrive twice or out of order, so an event only says "look again" and the answer comes from the API.
 */
billing.post("/webhook", async (req: Request & { rawBody?: Buffer }, res) => {
  if (mode === "off") {
    res.status(503).json({ error: "billing_closed" });
    return;
  }
  if (!req.rawBody || !webhookIsGenuine(req.rawBody, req.get("x-razorpay-signature") ?? "")) {
    res.status(400).json({ error: "bad_signature" });
    return;
  }
  const id: unknown = req.body?.payload?.subscription?.entity?.id;
  if (typeof id !== "string") {
    res.json({ ok: true });
    return;
  }
  const seenAt = Date.now();
  let entity: RazorpaySub;
  try {
    /* Razorpay waits five seconds, then sends it again later. */
    entity = await fetchSub(id, 4000);
  } catch (error) {
    /* Unknown here, such as a test event sent to the live site. Asking again would not help. */
    if (error instanceof RazorpayError && (error.status === 400 || error.status === 404)) {
      res.json({ ok: true });
      return;
    }
    throw error;
  }
  const known = await (await table()).findOne({ _id: id });
  const noted = entity.plan_id === planId && !Array.isArray(entity.notes) ? entity.notes.userId : undefined;
  const userId = known?.userId ?? noted;
  if (userId) await save(userId, entity, seenAt);
  res.json({ ok: true });
});

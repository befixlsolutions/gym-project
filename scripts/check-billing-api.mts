/* Runs the real API against a stand-in Razorpay. No real account or money.
   Needs an empty MongoDB database: TEST_MONGODB_URI=mongodb://localhost:27017/aaroh-billing-test npm run test:billing */
import { createHmac, randomUUID } from "node:crypto";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import type { BillingState } from "../shared/billing";
import type { CoachNotes } from "../shared/coach";

const uri = process.env.TEST_MONGODB_URI;
if (!uri) {
  console.error("Set TEST_MONGODB_URI to a throwaway database.");
  process.exit(1);
}

const KEY = "rzp_test_standin";
const SECRET = "standin-secret";
const HOOK = "standin-hook-secret";
const DAY = 24 * 60 * 60;
const seconds = () => Math.floor(Date.now() / 1000);
let passed = 0;

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
  passed += 1;
}

async function bodyOf(req: IncomingMessage) {
  const parts: Buffer[] = [];
  for await (const part of req) parts.push(part as Buffer);
  return parts.length ? JSON.parse(Buffer.concat(parts).toString()) : {};
}

/* ---- The stand-in ---- */
type Entity = {
  id: string; plan_id: string; status: string; current_end: number | null; charge_at: number | null; expire_by: number | null;
  paid_count: number; created_at: number; notes: Record<string, string> | [];
};
const subs = new Map<string, Entity>();
const cancels: { id: string; atEnd: boolean }[] = [];
let down = false;
let price = 69900;

const standin = createServer(async (req, res) => {
  const send = (status: number, data: object) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(data)); };
  const fail = (description: string) => send(400, { error: { code: "BAD_REQUEST_ERROR", description } });
  const body = await bodyOf(req);
  if (down) return send(500, { error: { description: "down" } });
  if (req.headers.authorization !== `Basic ${Buffer.from(`${KEY}:${SECRET}`).toString("base64")}`) return send(401, { error: { description: "Authentication failed" } });
  const [, , kind, id, action] = (req.url ?? "").split("/");
  if (kind === "plans") return send(200, { id, period: "monthly", interval: 1, item: { amount: price, currency: "INR" } });
  if (req.method === "POST" && !id) {
    const extra = Object.keys(body).filter((name) => !["plan_id", "total_count", "customer_notify", "expire_by", "notes"].includes(name));
    if (extra.length || !Number.isInteger(body.total_count)) return fail(`${extra} is/are not required and should not be sent`);
    const entity: Entity = {
      id: `sub_${randomUUID().replaceAll("-", "").slice(0, 14)}`, plan_id: body.plan_id, status: "created", current_end: null, charge_at: null,
      expire_by: body.expire_by, paid_count: 0, created_at: seconds(), notes: body.notes,
    };
    subs.set(entity.id, entity);
    return send(200, entity);
  }
  const entity = subs.get(id);
  if (!entity) return fail("The id provided does not exist");
  if (action === "cancel") {
    if (["cancelled", "expired"].includes(entity.status)) return fail(`Subscription is not cancellable in ${entity.status} status.`);
    if (body.cancel_at_cycle_end && entity.status !== "active") return fail("Subscription cannot be cancelled since no billing cycle is going on.");
    cancels.push({ id, atEnd: body.cancel_at_cycle_end });
    if (!body.cancel_at_cycle_end) entity.status = "cancelled";
  }
  return send(200, entity);
});
const listen = (server: { listen: (port: number, host: string, done: () => void) => unknown; address: () => unknown }) =>
  new Promise<number>((resolve) => { server.listen(0, "127.0.0.1", () => resolve((server.address() as AddressInfo).port)); });

/* ---- The real API ---- */
Object.assign(process.env, {
  MONGODB_URI: uri, JWT_SECRET: "billing-test", RAZORPAY_KEY_ID: KEY, RAZORPAY_KEY_SECRET: SECRET,
  RAZORPAY_PLAN_ID: "plan_coach", RAZORPAY_WEBHOOK_SECRET: HOOK, RAZORPAY_API_BASE: `http://127.0.0.1:${await listen(standin)}/v1`,
});
const { default: app } = await import("../server/src/app");
const { getDb } = await import("../server/src/db");
const api = createServer(app);
const root = `http://127.0.0.1:${await listen(api)}/api`;
/* Expected failures below would fill the screen. */
console.error = () => {};

type Answer<T> = { status: number; data: T };
async function person() {
  let cookie = "";
  const call = async <T = { error?: string }>(route: string, method = "GET", body?: object): Promise<Answer<T>> => {
    const response = await fetch(`${root}${route}`, { method, headers: { "Content-Type": "application/json", cookie }, body: body ? JSON.stringify(body) : undefined });
    cookie = response.headers.get("set-cookie")?.split(";")[0] ?? cookie;
    return { status: response.status, data: await response.json() as T };
  };
  await call("/auth/register", "POST", { name: "Test Person", email: `${randomUUID()}@example.com`, password: "a-long-password" });
  await call("/profile", "PUT", { goal: "general", daysPerWeek: 3, sessionMinutes: 45, equipment: "dumbbells", experience: "beginner", limitations: ["knees"], sex: "female", age: 30, heightCm: 165, weightKg: 62, locale: "en" });
  return {
    call,
    state: async () => (await call<BillingState>("/billing")).data,
    notes: async () => (await call<CoachNotes>("/coach")).data,
    buy: () => call<{ subscriptionId: string; keyId: string; error?: string }>("/billing/subscribe", "POST"),
    verify: (id: string, payment = "pay_1", signature = createHmac("sha256", SECRET).update(`${payment}|${id}`).digest("hex")) =>
      call<BillingState & { error?: string }>("/billing/verify", "POST", { subscriptionId: id, paymentId: payment, signature }),
  };
}

async function webhook(entity: Partial<Entity>, secret = HOOK) {
  const raw = JSON.stringify({ event: "subscription.updated", payload: { subscription: { entity } } }, null, 1);
  const response = await fetch(`${root}/billing/webhook`, { method: "POST", headers: { "Content-Type": "application/json", "x-razorpay-signature": createHmac("sha256", secret).update(raw).digest("hex") }, body: raw });
  return response.status;
}
const change = (id: string, next: Partial<Entity>) => Object.assign(subs.get(id)!, next);
const active = (days = 30) => ({ status: "active", paid_count: 1, current_end: seconds() + days * DAY, charge_at: seconds() + days * DAY });

try {
  const asha = await person();

  /* A plan with another price than the one on screen is never sold */
  assert(!(await asha.state()).open, "checkout stays closed when Razorpay would charge another price");
  assert((await asha.buy()).status === 503 && subs.size === 0, "and nothing is started");
  price = 79900;
  /* The server looks at the plan again after half a minute. */
  const realNow = Date.now;
  Date.now = () => realNow() + 31_000;

  /* Before paying */
  assert((await asha.state()).mode === "test" && (await asha.state()).open, "checkout is open in test mode");
  let notes = await asha.notes();
  assert(notes.days.length === 1 && notes.locked === 2, "one day is free, two are held back");
  assert((await fetch(`${root}/billing`)).status === 200, "a visitor can see whether checkout is open");
  assert((await fetch(`${root}/billing/subscribe`, { method: "POST" })).status === 401, "a visitor cannot buy without an account");

  /* Double taps and reopened checkouts share one subscription */
  const taps = await Promise.all([asha.buy(), asha.buy(), asha.buy()]);
  const id = taps.find((tap) => tap.status === 201)!.data.subscriptionId;
  assert(subs.size === 1, `three quick taps make one subscription, got ${subs.size}`);
  assert((await asha.buy()).data.subscriptionId === id, "coming back reopens the same checkout");
  assert(!(await asha.state()).access, "opening checkout gives nothing");

  /* Receipts */
  assert((await asha.verify(id, "pay_1", "0".repeat(64))).status === 400, "a made-up signature is refused");
  assert((await asha.verify(id, "pay_1", "short")).status === 400, "a short signature is refused");
  const thief = await person();
  assert((await thief.verify(id)).status === 400, "someone else's receipt is refused");
  assert(!(await thief.state()).access, "and opens nothing");
  const waiting = await asha.verify(id);
  assert(waiting.data.standing === "confirming" && waiting.data.access, "a real receipt opens Coach while UPI settles");
  assert((await asha.buy()).data.error === "already_subscribed", "no second checkout while the bank confirms");

  /* Webhooks */
  change(id, active());
  assert(await webhook({ id }, "wrong") === 400, "a webhook with a bad signature is refused");
  assert(await webhook({ id, status: "cancelled" }) === 200, "a signed webhook is accepted");
  assert((await asha.state()).standing === "active", "the state comes from Razorpay, not from the message");
  assert(await webhook({ id }) === 200, "the same webhook twice is harmless");
  assert(await webhook({ id: "sub_unknown" }) === 200, "a subscription from elsewhere is ignored");
  notes = await asha.notes();
  assert(notes.days.length === 3 && notes.locked === 0, "paying opens every day");
  assert((await asha.buy()).status === 409, "a member cannot buy twice");

  /* Cancel */
  const cancelled = await asha.call<BillingState>("/billing/cancel", "POST");
  assert(cancelled.data.standing === "ending" && cancelled.data.access && cancelled.data.nextCharge === null, "cancel keeps the paid month");
  assert(cancels.at(-1)?.id === id && cancels.at(-1)?.atEnd === true, "Razorpay was told to stop at the end of the month");
  assert((await asha.call("/billing/cancel", "POST")).status === 409, "cancelling twice does nothing");
  change(id, { status: "cancelled" });
  await webhook({ id });
  assert((await asha.state()).access, "still open until the month ends");

  /* The webhook alone is enough, when the browser closed before the receipt came back */
  const ravi = await person();
  const second = (await ravi.buy()).data.subscriptionId;
  change(second, active());
  const db = await getDb();
  await db.collection("subscriptions").deleteOne({ _id: second as never });
  await webhook({ id: second });
  assert((await ravi.state()).standing === "active", "a webhook finds the person from the notes");

  /* Failed payments */
  change(second, { status: "pending", current_end: seconds() + 60 * DAY });
  await webhook({ id: second });
  assert((await ravi.state()).standing === "retrying" && (await ravi.state()).access, "a failed payment gets time to recover");
  change(second, { status: "halted" });
  await webhook({ id: second });
  assert((await ravi.state()).standing === "stopped", "after the last retry it stops");
  const again = await ravi.buy();
  assert(again.status === 201 && again.data.subscriptionId !== second, "a stopped plan can be bought again");
  assert(cancels.at(-1)?.id === second && cancels.at(-1)?.atEnd === false, "and the stopped one is closed first");

  /* Trouble at Razorpay */
  const mina = await person();
  down = true;
  assert((await mina.buy()).status === 502, "a buy fails cleanly when Razorpay is down");
  assert((await ravi.call("/billing")).status === 200, "the page still loads");
  assert(await webhook({ id: second }) === 500, "a webhook is asked for again");
  down = false;
  assert((await mina.buy()).status === 201, "and buying works again after");

  const other = { id: "sub_other", plan_id: "plan_something_else", status: "active", current_end: seconds() + DAY, charge_at: null, expire_by: null, paid_count: 1, created_at: seconds(), notes: [] as [] };
  subs.set(other.id, other);
  assert(await webhook({ id: other.id }) === 200, "another product's subscription is accepted");
  assert(await db.collection("subscriptions").findOne({ _id: other.id as never }) === null, "but not stored");

  console.log(`billing API checks passed (${passed})`);
  await db.dropDatabase();
  process.exit(0);
} catch (error) {
  console.log(error);
  process.exit(1);
}

import "dotenv/config";
import { createHmac, timingSafeEqual } from "node:crypto";
import { COACH_INR, type SubStatus } from "../../shared/billing.js";

const settings = {
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID?.trim() ?? "",
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET?.trim() ?? "",
  RAZORPAY_PLAN_ID: process.env.RAZORPAY_PLAN_ID?.trim() ?? "",
  RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ?? "",
};
/* Only the payment tests change this, to talk to a stand-in. */
const base = process.env.RAZORPAY_API_BASE || "https://api.razorpay.com/v1";

const missing = Object.entries(settings).filter(([, value]) => !value).map(([name]) => name);
if (missing.length > 0 && missing.length < 4) console.warn(`Coach checkout is off. Missing: ${missing.join(", ")}`);

export const keyId = settings.RAZORPAY_KEY_ID;
export const planId = settings.RAZORPAY_PLAN_ID;
export const live = keyId.startsWith("rzp_live_");
export const mode = missing.length > 0 ? "off" : live ? "live" : "test";

export type RazorpaySub = {
  id: string;
  plan_id: string;
  status: SubStatus;
  current_end: number | null;
  charge_at: number | null;
  expire_by: number | null;
  paid_count: number;
  created_at: number;
  /** Razorpay sends an empty array when there are none. */
  notes: Record<string, string> | [];
};

export class RazorpayError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(`Razorpay ${status}: ${message}`);
    this.status = status;
  }
}

async function call<T>(path: string, body?: object, timeoutMs = 8000): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${settings.RAZORPAY_KEY_SECRET}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await response.json().catch(() => null) as (T & { error?: { description?: string } }) | null;
  if (!response.ok || !data) throw new RazorpayError(response.status, data?.error?.description ?? "no readable answer");
  return data;
}

export function fetchSub(id: string, timeoutMs?: number): Promise<RazorpaySub> {
  return call(`/subscriptions/${encodeURIComponent(id)}`, undefined, timeoutMs);
}

export function createSub(userId: string, expireBy: number): Promise<RazorpaySub> {
  return call("/subscriptions", {
    plan_id: planId,
    /* Razorpay needs an end. Ten years of months, and the person can cancel at any time. */
    total_count: 120,
    customer_notify: true,
    expire_by: expireBy,
    notes: { userId },
  });
}

export function cancelSub(id: string, atCycleEnd: boolean): Promise<RazorpaySub> {
  return call(`/subscriptions/${encodeURIComponent(id)}/cancel`, { cancel_at_cycle_end: atCycleEnd });
}

type RazorpayPlan = { period: string; interval: number; item: { amount: number; currency: string } };

let planCheck: { ok: boolean; until: number } | null = null;

/** The screen says one price. Make sure Razorpay would charge the same one. */
export async function planIsRight(): Promise<boolean> {
  if (mode === "off") return false;
  if (planCheck && Date.now() < planCheck.until) return planCheck.ok;
  let ok = false;
  try {
    const plan = await call<RazorpayPlan>(`/plans/${encodeURIComponent(planId)}`);
    ok = plan.item.amount === COACH_INR * 100 && plan.item.currency === "INR" && plan.period === "monthly" && plan.interval === 1;
    if (!ok) console.error(`Coach checkout is closed: ${planId} is not ₹${COACH_INR} a month.`);
  } catch (error) {
    console.error("Coach checkout is closed: could not read the Razorpay plan.", error);
  }
  planCheck = { ok, until: Date.now() + (ok ? 60 * 60 * 1000 : 30 * 1000) };
  return ok;
}

function matches(secret: string, content: string | Buffer, signature: string): boolean {
  const expected = Buffer.from(createHmac("sha256", secret).update(content).digest("hex"));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function paymentIsGenuine(subscriptionId: string, paymentId: string, signature: string): boolean {
  return matches(settings.RAZORPAY_KEY_SECRET, `${paymentId}|${subscriptionId}`, signature);
}

export function webhookIsGenuine(rawBody: Buffer, signature: string): boolean {
  return matches(settings.RAZORPAY_WEBHOOK_SECRET, rawBody, signature);
}

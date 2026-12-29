/* Finds or makes the monthly Coach plan in your Razorpay account and prints its id.
   Reads RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET from server/.env. Run: npm run razorpay:plan */
import path from "node:path";
import { config } from "dotenv";
import { COACH_INR } from "../shared/billing";

config({ path: path.resolve(import.meta.dirname, "../server/.env"), quiet: true });

const id = process.env.RAZORPAY_KEY_ID?.trim();
const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
if (!id || !secret) {
  console.error("Put RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env first.");
  process.exit(1);
}

type Plan = { id: string; period: string; interval: number; item: { name: string; amount: number; currency: string } };

async function razorpay<T>(route: string, body?: object): Promise<T> {
  const response = await fetch(`${process.env.RAZORPAY_API_BASE || "https://api.razorpay.com/v1"}${route}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json() as T & { error?: { description?: string } };
  if (!response.ok) {
    console.error(`Razorpay said no (${response.status}): ${data.error?.description ?? "no reason given"}`);
    process.exit(1);
  }
  return data;
}

const amount = COACH_INR * 100;
const { items } = await razorpay<{ items: Plan[] }>("/plans?count=100");
const existing = items.find((plan) => plan.item.amount === amount && plan.item.currency === "INR" && plan.period === "monthly" && plan.interval === 1);
const plan = existing ?? await razorpay<Plan>("/plans", {
  period: "monthly",
  interval: 1,
  item: { name: "Aaroh Coach", amount, currency: "INR", description: "Coach notes for your training week" },
});

console.log(`${existing ? "Found" : "Made"} the ₹${COACH_INR} a month plan "${plan.item.name}" in ${id.startsWith("rzp_live_") ? "LIVE" : "test"} mode.`);
console.log(`RAZORPAY_PLAN_ID=${plan.id}`);

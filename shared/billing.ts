/** Coach costs this much a month. The server refuses to sell a Razorpay plan with any other price. */
export const COACH_INR = 799;

export type SubStatus =
  | "created" | "authenticated" | "active" | "pending" | "halted"
  | "paused" | "cancelled" | "completed" | "expired";

/** One Razorpay subscription, plus the three things we have to remember ourselves. Times are unix seconds. */
export type Sub = {
  status: SubStatus;
  createdAt: number;
  currentEnd: number | null;
  chargeAt: number | null;
  /** When checkout handed back a valid signature. UPI can take a day to confirm the money after that. */
  approvedAt: number | null;
  /** End of the last month that was actually paid for. */
  paidUntil: number | null;
  /** The month end the person asked to stop at. If the subscription still runs past it, it was not stopped. */
  stopsAt: number | null;
};

export type Standing = "none" | "confirming" | "active" | "ending" | "retrying" | "paused" | "stopped";

export type Membership = {
  standing: Standing;
  access: boolean;
  /** Notes stay open until here, when no more payments are coming. */
  until: number | null;
  nextCharge: number | null;
};

export type BillingState = Membership & {
  /** off: no Razorpay keys on the server, so Coach is free to read and cannot be bought. */
  mode: "off" | "test" | "live";
  /** Whether a new checkout can start right now. */
  open: boolean;
};

export const noMembership: Membership = { standing: "none", access: false, until: null, nextCharge: null };

const DAY = 24 * 60 * 60;
const CONFIRM_WINDOW = 2 * DAY;
/** A renewal can settle late. Do not lock a paying member out over it. */
const RENEWAL_GRACE = 3 * DAY;

export function standingOf(sub: Sub, now: number): Membership {
  const paid = sub.paidUntil != null && now < sub.paidUntil;
  switch (sub.status) {
    case "created":
      return sub.approvedAt != null && now - sub.approvedAt < CONFIRM_WINDOW
        ? { ...noMembership, standing: "confirming", access: true }
        : noMembership;
    case "authenticated":
      return { ...noMembership, standing: "confirming", access: true };
    case "active": {
      const end = sub.currentEnd ?? now;
      if (sub.stopsAt != null && end <= sub.stopsAt) return now < end ? { ...noMembership, standing: "ending", access: true, until: end } : noMembership;
      return { ...noMembership, standing: "active", access: now < end + RENEWAL_GRACE, nextCharge: sub.chargeAt ?? sub.currentEnd };
    }
    case "pending":
      return { ...noMembership, standing: "retrying", access: true };
    case "paused":
      return { ...noMembership, standing: "paused", access: paid, until: paid ? sub.paidUntil : null };
    case "halted":
      return { ...noMembership, standing: "stopped", access: paid, until: paid ? sub.paidUntil : null };
    case "cancelled":
    case "completed":
      return paid ? { ...noMembership, standing: "ending", access: true, until: sub.paidUntil } : noMembership;
    case "expired":
      return noMembership;
  }
}

/** Someone who left and came back has several subscriptions. The one that gives access speaks for them, then the newest. */
export function currentSub<T extends Sub>(subs: T[], now: number): { sub: T; membership: Membership } | null {
  const ranked = subs
    .map((sub) => ({ sub, membership: standingOf(sub, now) }))
    .filter((entry) => entry.membership.standing !== "none")
    .sort((a, b) => Number(b.membership.access) - Number(a.membership.access) || b.sub.createdAt - a.sub.createdAt);
  return ranked[0] ?? null;
}

/** While anything else is running, a second checkout would charge the person twice. */
export function canSubscribe(standing: Standing): boolean {
  return standing === "none" || standing === "stopped";
}

export function canCancel(standing: Standing): boolean {
  return standing === "active" || standing === "retrying" || standing === "paused";
}

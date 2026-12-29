import { canCancel, canSubscribe, currentSub, standingOf, type Sub, type SubStatus } from "../shared/billing";

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

const DAY = 24 * 60 * 60;
const now = 1_800_000_000;
const sub = (status: SubStatus, extra: Partial<Sub> = {}): Sub => ({
  status, createdAt: now - DAY, currentEnd: null, chargeAt: null, approvedAt: null, paidUntil: null, stopsAt: null, ...extra,
});
const paid = { currentEnd: now + 20 * DAY, chargeAt: now + 20 * DAY, paidUntil: now + 20 * DAY };
const at = (value: Sub, time = now) => standingOf(value, time);

/* Opening checkout is not paying. */
assert(!at(sub("created")).access, "an unpaid checkout gives nothing");
assert(at(sub("created", { approvedAt: now - 60 })).access, "a signed receipt opens Coach while UPI settles");
assert(!at(sub("created", { approvedAt: now - 3 * DAY })).access, "a receipt that never settles stops counting");
assert(!at(sub("expired")).access, "an expired checkout gives nothing");

assert(at(sub("active", paid)).nextCharge === now + 20 * DAY, "an active plan knows its next payment");
assert(at(sub("active", paid), now + 21 * DAY).access, "a renewal may settle a day late");
assert(!at(sub("active", paid), now + 24 * DAY).access, "a renewal that never lands closes Coach");

/* Cancelling keeps the paid month and nothing more. */
const ending = sub("active", { ...paid, stopsAt: paid.currentEnd });
assert(at(ending).standing === "ending" && at(ending).access && at(ending).nextCharge === null, "a cancelled plan shows no next payment");
assert(!at(ending, now + 20 * DAY).access, "a cancelled plan closes at the end of the month");
const stillRunning = sub("active", { ...paid, stopsAt: paid.currentEnd, currentEnd: now + 50 * DAY, paidUntil: now + 50 * DAY });
assert(at(stillRunning).standing === "active", "a plan that kept charging is not shown as ending");
assert(at(sub("cancelled", { paidUntil: now + DAY })).access, "cancelled in the UPI app: the paid month still counts");
assert(!at(sub("cancelled", { currentEnd: now + 20 * DAY, paidUntil: now - DAY })).access, "a month nobody paid for gives nothing");

assert(at(sub("pending")).access, "a retry in progress keeps Coach open");
assert(!at(sub("halted", { paidUntil: now - DAY })).access, "a stopped plan closes Coach");
assert(!at(sub("paused", { paidUntil: now - DAY })).access, "a paused plan closes after the paid month");

/* Nobody pays twice. */
for (const status of ["authenticated", "active", "pending", "paused"] as const) {
  assert(!canSubscribe(at(sub(status, paid)).standing), `${status} blocks a second checkout`);
}
assert(!canSubscribe(at(ending).standing), "a paid month blocks a second checkout");
assert(canSubscribe(at(sub("halted")).standing) && canSubscribe(at(sub("cancelled")).standing), "a finished plan can be bought again");
assert(canCancel("active") && !canCancel("ending") && !canCancel("none"), "only a running plan can be cancelled");

const old = sub("cancelled", { createdAt: now - 90 * DAY, paidUntil: now - 60 * DAY });
const running = sub("active", { ...paid, createdAt: now - 10 * DAY });
const abandoned = sub("created", { createdAt: now });
assert(currentSub([old, running, abandoned], now)?.sub === running, "the running plan speaks for the person");
assert(currentSub([old, abandoned], now) === null, "old and abandoned checkouts say nothing");

console.log("billing checks passed");

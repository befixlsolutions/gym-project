import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Subscription } from "@shared/types";
import { api } from "../api";

type Step = "pick" | "paying" | "done" | "cancel-confirm" | "cancelling" | "cancelled";
type Method = "upi" | "card";

export function CheckoutModal({
  open,
  subscription,
  onClose,
  onSubscribed,
  onCancelled,
}: {
  open: boolean;
  subscription: Subscription | null;
  onClose: () => void;
  onSubscribed: (sub: Subscription) => void;
  onCancelled: () => void;
}) {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>("pick");
  const [method, setMethod] = useState<Method>("upi");
  const [upiId, setUpiId] = useState("");
  const [card, setCard] = useState({ number: "", expiry: "", cvv: "" });
  const [error, setError] = useState<string | null>(null);
  const [paidUntil, setPaidUntil] = useState<string | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) setStep(subscription?.active ? "pick" : "pick");
    if (!open) { setStep("pick"); setError(null); }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function pay() {
    setError(null);
    if (method === "upi" && !upiId.includes("@")) { setError("Enter a valid UPI ID (eg. name@upi)"); return; }
    if (method === "card" && card.number.replace(/\s/g, "").length < 16) { setError("Enter a valid card number"); return; }
    setStep("paying");
    await new Promise((r) => setTimeout(r, 1800));
    try {
      const { subscription: sub } = await api<{ subscription: Subscription }>("/api/subscribe", {
        method: "POST",
        body: JSON.stringify({ plan: "coach", method }),
      });
      setStep("done");
      onSubscribed(sub);
    } catch {
      setStep("pick");
      setError("Payment failed. Please try again.");
    }
  }

  async function cancel() {
    setStep("cancelling");
    try {
      const res = await api<{ paidUntil: string }>("/api/subscription", { method: "DELETE" });
      setPaidUntil(res.paidUntil);
      setStep("cancelled");
      onCancelled();
    } catch {
      setStep("cancel-confirm");
      setError("Could not cancel. Try again.");
    }
  }

  return (
    <div ref={overlayRef} className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 backdrop-blur-sm sm:items-center" onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}>
      <div className="w-full max-w-md rounded-t-[32px] bg-surface p-6 shadow-2xl sm:rounded-[32px]">

        {/* Header */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted">{subscription?.active ? t("checkout.manage") : t("checkout.title")}</p>
            <p className="mt-0.5 font-display text-2xl">Coach · <span className="text-accent">₹799</span><span className="text-base text-muted">/mo</span></p>
          </div>
          <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted">✕</button>
        </div>

        {/* Active subscription management */}
        {subscription?.active && step === "pick" && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#e8f5e9] p-4 dark:bg-[#1b3a1f]">
              <p className="font-bold text-[#2e7d32] dark:text-[#81c784]">✓ {t("checkout.active")}</p>
              <p className="mt-1 text-sm text-muted">{t("checkout.nextPayment")} {subscription.nextPaymentOn}</p>
            </div>
            <button type="button" onClick={() => setStep("cancel-confirm")} className="w-full rounded-2xl border border-line py-3 text-sm text-muted">
              {t("checkout.cancel")}
            </button>
          </div>
        )}

        {/* Cancel confirm */}
        {step === "cancel-confirm" && (
          <div className="space-y-4">
            <p className="text-muted">{t("checkout.cancelNote")} {subscription?.nextPaymentOn}.</p>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => { setStep("pick"); setError(null); }} className="rounded-2xl border border-line py-3 font-medium">{t("back")}</button>
              <button type="button" onClick={() => void cancel()} className="rounded-2xl bg-red-500 py-3 font-bold text-white">{t("checkout.confirmCancel")}</button>
            </div>
          </div>
        )}

        {/* Cancelling spinner */}
        {step === "cancelling" && (
          <div className="flex flex-col items-center gap-3 py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-line border-t-accent" />
            <p className="text-muted">{t("checkout.cancelling")}</p>
          </div>
        )}

        {/* Cancelled */}
        {step === "cancelled" && (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <p className="text-4xl">✓</p>
            <p className="text-xl font-bold">{t("checkout.cancelledTitle")}</p>
            <p className="text-muted">{t("checkout.cancelledNote")} {paidUntil}.</p>
            <button type="button" onClick={onClose} className="mt-2 rounded-full bg-accent px-6 py-2.5 font-bold text-white">{t("checkout.close")}</button>
          </div>
        )}

        {/* New subscription — method picker */}
        {!subscription?.active && step === "pick" && (
          <div className="space-y-4">
            {/* Method tabs */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-line/30 p-1">
              {(["upi", "card"] as Method[]).map((m) => (
                <button key={m} type="button" onClick={() => setMethod(m)}
                  className={`rounded-xl py-2.5 text-sm font-bold transition-colors ${method === m ? "bg-surface shadow-sm" : "text-muted"}`}>
                  {m === "upi" ? "UPI Autopay" : "Card"}
                </button>
              ))}
            </div>

            {method === "upi" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted">UPI ID</label>
                <input
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@upi"
                  className="w-full rounded-2xl border border-line bg-panel px-4 py-3 outline-none focus:border-accent"
                />
                <p className="mt-1.5 text-xs text-muted">Auto-debit of ₹799 will be set up. You can cancel any time.</p>
              </div>
            )}

            {method === "card" && (
              <div className="space-y-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted">Card Number</label>
                  <input
                    value={card.number}
                    onChange={(e) => setCard({ ...card, number: e.target.value.replace(/\D/g, "").replace(/(.{4})/g, "$1 ").trim().slice(0, 19) })}
                    placeholder="1234 5678 9012 3456"
                    inputMode="numeric"
                    className="w-full rounded-2xl border border-line bg-panel px-4 py-3 font-mono tracking-widest outline-none focus:border-accent"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-muted">Expiry</label>
                    <input value={card.expiry} onChange={(e) => setCard({ ...card, expiry: e.target.value })} placeholder="MM/YY" className="w-full rounded-2xl border border-line bg-panel px-4 py-3 outline-none focus:border-accent" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-muted">CVV</label>
                    <input value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value })} placeholder="•••" type="password" maxLength={4} className="w-full rounded-2xl border border-line bg-panel px-4 py-3 outline-none focus:border-accent" />
                  </div>
                </div>
              </div>
            )}

            {error && <p className="text-sm font-medium text-red-500">{error}</p>}

            <button type="button" onClick={() => void pay()} className="w-full rounded-2xl bg-accent py-4 text-lg font-bold text-white">
              {t("checkout.pay")} ₹799
            </button>
            <p className="text-center text-xs text-muted">{t("checkout.secured")}</p>
          </div>
        )}

        {/* Paying spinner */}
        {step === "paying" && (
          <div className="flex flex-col items-center gap-4 py-10">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-line border-t-accent" />
            <p className="font-medium">{t("checkout.processing")}</p>
            <p className="text-sm text-muted">{method === "upi" ? "Waiting for UPI confirmation…" : "Verifying card…"}</p>
          </div>
        )}

        {/* Success */}
        {step === "done" && (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#e8f5e9] text-3xl dark:bg-[#1b3a1f]">✓</div>
            <p className="text-xl font-bold">{t("checkout.successTitle")}</p>
            <p className="text-muted">{t("checkout.successNote")}</p>
            <button type="button" onClick={onClose} className="mt-2 rounded-full bg-accent px-6 py-2.5 font-bold text-white">{t("checkout.close")}</button>
          </div>
        )}

      </div>
    </div>
  );
}

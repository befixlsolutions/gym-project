import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { BillingState } from "@shared/billing";
import { api, ApiError } from "./api";
import { useAuth } from "./auth";

type Receipt = { razorpay_payment_id: string; razorpay_subscription_id: string; razorpay_signature: string };
type Checkout = new (options: object) => { open: () => void };

declare global {
  interface Window { Razorpay?: Checkout }
}

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
let loading: Promise<Checkout> | null = null;

/** Razorpay's own checkout page script. Loaded only when someone presses the button. */
function loadCheckout(): Promise<Checkout> {
  loading ??= new Promise<Checkout>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    const fail = () => {
      loading = null;
      script.remove();
      reject(new ApiError("load"));
    };
    script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : fail());
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}

/** Resolves with the receipt, or null when the person closes checkout. */
function pay(Razorpay: Checkout, options: object): Promise<Receipt | null> {
  return new Promise((resolve) => {
    new Razorpay({ ...options, handler: resolve, modal: { ondismiss: () => resolve(null) } }).open();
  });
}

export type BillingAction = "subscribe" | "cancel";

/** The person's Coach plan. changed counts finished actions, so a screen can load what an action opened. */
export function useBilling() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const user = session?.user;
  const [state, setState] = useState<BillingState | null>(null);
  const [busy, setBusy] = useState<BillingAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [changed, setChanged] = useState(0);

  const reload = useCallback(async () => {
    setState(await api<BillingState>("/api/billing"));
  }, []);

  useEffect(() => {
    reload().catch(() => setState(null));
  }, [reload, user?.id]);

  async function run(action: BillingAction, work: () => Promise<void>) {
    setBusy(action);
    setError(null);
    try {
      await work();
      setChanged((count) => count + 1);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.code : "server");
    }
    setBusy(null);
  }

  const subscribe = () => run("subscribe", async () => {
    const [Razorpay, order] = await Promise.all([
      loadCheckout(),
      api<{ subscriptionId: string; keyId: string }>("/api/billing/subscribe", { method: "POST" }),
    ]);
    const receipt = await pay(Razorpay, {
      key: order.keyId,
      subscription_id: order.subscriptionId,
      name: t("brand"),
      description: t("billing.product"),
      prefill: { name: user?.name, email: user?.email },
      theme: { color: "#0e1a30" },
    });
    if (!receipt) {
      await reload();
      return;
    }
    setState(await api<BillingState>("/api/billing/verify", {
      method: "POST",
      body: JSON.stringify({
        subscriptionId: order.subscriptionId,
        paymentId: receipt.razorpay_payment_id,
        signature: receipt.razorpay_signature,
      }),
    }));
  });

  const cancel = () => run("cancel", async () => {
    setState(await api<BillingState>("/api/billing/cancel", { method: "POST" }));
  });

  return { state, busy, error, changed, subscribe, cancel };
}

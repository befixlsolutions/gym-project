import { useCallback, useEffect, useRef, useState } from "react";
import type { FoodEntry } from "@shared/types";
import { api } from "../../api";

type Change = (items: FoodEntry[]) => FoodEntry[];

/**
 * One day of food. Changes show at once and are sent one after another, so a slow save can never overwrite a newer one.
 * A save sends the whole day, so only the newest list of each day has to go out.
 */
export function useFoodDay(date: string) {
  const [day, setDay] = useState<{ date: string; items: FoodEntry[] } | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const unsent = useRef(new Map<string, FoodEntry[]>());
  const sending = useRef(false);
  const items = day?.date === date ? day.items : null;

  const load = useCallback((isCurrent: () => boolean) => {
    setLoadFailed(false);
    const waiting = unsent.current.get(date);
    if (waiting) {
      setDay({ date, items: waiting });
      return;
    }
    api<{ items: FoodEntry[] }>(`/api/food/${date}`)
      .then((data) => { if (isCurrent()) setDay({ date, items: data.items }); })
      .catch(() => { if (isCurrent()) setLoadFailed(true); });
  }, [date]);

  useEffect(() => {
    let current = true;
    load(() => current);
    return () => { current = false; };
  }, [load]);

  const send = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    setSaveFailed(false);
    try {
      for (let next = [...unsent.current][0]; next; next = [...unsent.current][0]) {
        const [on, list] = next;
        await api(`/api/food/${on}`, { method: "PUT", body: JSON.stringify({ items: list }) });
        if (unsent.current.get(on) === list) unsent.current.delete(on);
      }
    } catch {
      setSaveFailed(true);
    } finally {
      sending.current = false;
    }
  }, []);

  /** Does nothing until the day has loaded, so a failed load can never wipe what is already saved. */
  const change = useCallback((edit: Change) => {
    if (!items) return;
    const next = edit(items);
    setDay({ date, items: next });
    unsent.current.set(date, next);
    void send();
  }, [date, items, send]);

  return { items, change, loadFailed, saveFailed, reload: () => load(() => true), resend: () => void send() };
}

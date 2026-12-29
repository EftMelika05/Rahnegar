"use client";
import { useState } from "react";
import { setSaved } from "./saves-api";
import { useStore } from "./state";

export function useSaved(key: string) {
  const { data, acceptServerData, notice } = useStore();
  const [busy, setBusy] = useState(false);
  const saved = data.saved.includes(key);
  async function toggle() {
    if (!data.user) return notice("برای ذخیره کردن وارد حساب شو.");
    if (busy) return;
    setBusy(true);
    try {
      await setSaved(key, !saved);
      acceptServerData((d) => ({ ...d, saved: saved ? d.saved.filter((x) => x !== key) : [...d.saved, key] }));
      notice(saved ? "از ذخیره‌ها حذف شد." : "ذخیره شد.");
    } catch (error) {
      notice(error instanceof Error ? error.message : "ذخیره ناموفق بود.");
    } finally {
      setBusy(false);
    }
  }
  return { saved, busy, toggle };
}

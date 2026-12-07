"use client";

import { useCallback, useSyncExternalStore } from "react";

const KEY = "shopos.staffName";
const EVENT = "shopos:staff-name";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

/**
 * The name of whoever is using this device, remembered locally. Stands in
 * for sign-in until accounts exist, so checklist entries say who did them.
 */
export function useStaffName(): [string, (name: string) => void] {
  const name = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(KEY) ?? "",
    () => "",
  );
  const setName = useCallback((next: string) => {
    window.localStorage.setItem(KEY, next);
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [name, setName];
}

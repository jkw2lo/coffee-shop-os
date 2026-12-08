import type { Weekday } from "@/db/schema";
import { addDays, toMinutes, weekdayOf, type ShopNow } from "@/core/playbook/time";

export type NextOrder = {
  /** Shop-local date of the next order day. */
  date: string;
  isToday: boolean;
  /** Minutes since midnight of the cutoff, if the vendor has one. */
  cutoffMinutes: number | null;
};

/**
 * The next day an order should be placed with a vendor. Today counts until
 * its cutoff passes; after that, the next order day.
 */
export function nextOrderDay(
  orderDays: Weekday[],
  cutoffTime: string | null,
  now: ShopNow,
): NextOrder | null {
  if (!orderDays.length) return null;
  const cutoffMinutes = cutoffTime ? toMinutes(cutoffTime) : null;
  for (let offset = 0; offset < 8; offset++) {
    const date = addDays(now.date, offset);
    if (!orderDays.includes(weekdayOf(date))) continue;
    if (offset === 0 && cutoffMinutes !== null && now.minutes >= cutoffMinutes) continue;
    return { date, isToday: offset === 0, cutoffMinutes };
  }
  return null;
}

/** The first delivery day after an order date, or null if none is set. */
export function nextDeliveryDay(deliveryDays: Weekday[], orderDate: string): string | null {
  if (!deliveryDays.length) return null;
  for (let offset = 1; offset <= 7; offset++) {
    const date = addDays(orderDate, offset);
    if (deliveryDays.includes(weekdayOf(date))) return date;
  }
  return null;
}

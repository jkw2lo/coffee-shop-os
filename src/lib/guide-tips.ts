/**
 * One-time tips the mascot offers the first time someone opens a page. Each
 * is shown once per device; "Show me" highlights the thing it talks about.
 */
export type GuideTipEntry = {
  title: string;
  body: string;
  /** CSS selector for what "Show me" should highlight. */
  target?: string;
};

export const GUIDE_TIPS = {
  start: {
    title: "Set up at your pace",
    body: "Work through these steps in any order. Skip anything you don't need; you can come back any time from Today.",
  },
  recipes: {
    title: "Busy shift? Try the quick sheet",
    body: "It shows every recipe's amounts on one screen, so nobody has to open recipes one by one.",
    target: 'a[href="/recipes/quick"]',
  },
  quickSheet: {
    title: "Pick a size",
    body: "Tap a size like 16 oz iced to see just those amounts. Turn on Steps to see the method too.",
    target: '[data-tour="sizes"]',
  },
  procedures: {
    title: "Step through",
    body: "Tap Step through for big, one-step-at-a-time instructions with check-offs and timers. Handy propped up by the machine.",
    target: 'a[href^="/guide/"]',
  },
  checklists: {
    title: "How checklists work",
    body: "Checklists appear on Today when they're due. Link an item to a procedure and staff get a How to link right on that item.",
    target: 'a[href="/playbook/checklists/new"]',
  },
  inventory: {
    title: "Counting stock",
    body: "Count once a week or before you order. With deliveries, waste and sales, the app keeps an estimate of what's on hand in between.",
    target: '[data-tour="start-count"]',
  },
  orders: {
    title: "Ordering",
    body: "Each vendor's order day shows here. Starting an order fills in everything below par, so you only check it and send it.",
  },
  brand: {
    title: "Start with your brand kit",
    body: "Set your colours, fonts and logo once. Every sign, label and post you make here uses them.",
    target: 'a[href="/brand/kit"]',
  },
  timeclock: {
    title: "Clocking in",
    body: "Staff clock in and out from Today or here. Managers can fix a missed punch and download hours for payroll.",
  },
} satisfies Record<string, GuideTipEntry>;

export type GuideTipId = keyof typeof GUIDE_TIPS;

export const TIP_SEEN_PREFIX = "shopos_tip:";
export const TIPS_OFF_KEY = "shopos_tips_off";

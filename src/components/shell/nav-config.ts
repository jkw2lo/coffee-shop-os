import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Package,
  Palette,
  Sun,
  type LucideIcon,
} from "lucide-react";

/** Main sections. Shared by the server (role filtering) and client (active state). */
export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  description: string;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Today", icon: Sun, description: "What needs doing now" },
  {
    href: "/recipes",
    label: "Recipes",
    icon: BookOpen,
    description: "Drinks, food, batch recipes and menus",
  },
  {
    href: "/playbook",
    label: "Playbook",
    icon: ClipboardCheck,
    description: "SOPs, checklists, training, equipment",
  },
  {
    href: "/stock",
    label: "Stock",
    icon: Package,
    description: "Inventory, ordering, vendors, packaging",
  },
  {
    href: "/plan",
    label: "Plan",
    icon: CalendarDays,
    description: "Forecast, schedule, marketing, reports",
  },
  {
    href: "/brand",
    label: "Brand",
    icon: Palette,
    description: "Logo, colours, cups, bags, menus and signs",
  },
];


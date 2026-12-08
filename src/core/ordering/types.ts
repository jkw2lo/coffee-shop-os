import type { PoStatus } from "@/db/schema";

export type ScheduleRow = {
  vendorId: string;
  vendorName: string;
  nextOrderDate: string | null;
  isToday: boolean;
  cutoffTime: string | null;
  /** Today's cutoff has passed and nothing was sent today. */
  missedToday: boolean;
  deliveryDate: string | null;
  openOrder: { id: string; status: PoStatus; lineCount: number } | null;
  /** Items from this vendor below par (or never counted, with a par). */
  suggestedCount: number;
  minimumOrder: number | null;
};

export type OrderListRow = {
  id: string;
  vendorId: string;
  vendorName: string;
  status: PoStatus;
  orderDate: string;
  expectedDate: string | null;
  total: number;
  lineCount: number;
  sentAt: number | null;
  receivedAt: number | null;
  shortCount: number;
};

export type OrderLineRow = {
  id: string;
  itemId: string;
  vendorItemId: string | null;
  itemName: string;
  sku: string;
  packDescription: string;
  packBaseQty: number;
  packPrice: number;
  packsOrdered: number;
  packsReceived: number | null;
  receivedNote: string;
  /** Stock context, in count units. */
  onHandBase: number | null;
  parLevel: number | null;
  countUnit: string;
  countFactor: number;
  suggested: number;
};

export type AddableItem = {
  vendorItemId: string;
  itemId: string;
  itemName: string;
  packDescription: string;
  packPrice: number;
  suggested: number;
};

export type OrderDetail = {
  id: string;
  status: PoStatus;
  orderDate: string;
  expectedDate: string | null;
  note: string;
  sentAt: number | null;
  sentBy: string;
  receivedAt: number | null;
  receivedBy: string;
  shopName: string;
  vendor: {
    id: string;
    name: string;
    repName: string;
    email: string;
    phone: string;
    website: string;
    accountNumber: string;
    minimumOrder: number | null;
  };
  lines: OrderLineRow[];
  addable: AddableItem[];
};

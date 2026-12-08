import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  checklistResults,
  checklistRuns,
  checklists,
  complianceItems,
  componentAmounts,
  equipment,
  inventoryCountLines,
  inventoryCounts,
  items,
  maintenanceLogs,
  posMappings,
  purchaseOrderLines,
  purchaseOrders,
  recipeComponents,
  recipes,
  recipeVariants,
  salesLines,
  sopSteps,
  sops,
  timeEntries,
  trainingAssignments,
  trainingPaths,
  trainingProgress,
  trainingSteps,
  users,
  vendorItemPrices,
  vendorItems,
  vendors,
  wasteEntries,
} from "@/db/schema";
import type { Capability } from "@/lib/auth/permissions";
import type { FeatureId, FeatureSet } from "@/lib/features";
import { computeAllRecipeCosts } from "@/lib/recipes/cost-data";
import { loadEdges } from "@/lib/recipes/edges";
import { rollUpAllergens, sortAllergens } from "@/lib/recipes/graph";
import { posKey } from "@/lib/sales/csv";

export type Cell = string | number | boolean | null;
export type Row = Record<string, Cell>;
export type ColumnType = "text" | "number" | "money" | "percent" | "date" | "datetime" | "bool";
export type Column = { key: string; label: string; type?: ColumnType };

export const DATA_GROUPS = ["Recipes", "Stock", "Playbook", "Sales", "Team"] as const;
export type DataGroup = (typeof DATA_GROUPS)[number];

export type Dataset = {
  id: string;
  title: string;
  description: string;
  group: DataGroup;
  /** Any one of these lets someone see it. */
  capabilities: Capability[];
  /** Any one of these must be switched on; none = always available. */
  features?: FeatureId[];
  columns: Column[];
  load: () => Promise<Row[]>;
};

const ms = (d: Date | null | undefined) => (d ? d.getTime() : null);
const round = (n: number | null | undefined, dp = 4) => (n == null ? null : Math.round(n * 10 ** dp) / 10 ** dp);

async function recipeRows() {
  const [rows, variants] = await Promise.all([
    db.select().from(recipes).orderBy(asc(recipes.name)),
    db.select().from(recipeVariants).orderBy(asc(recipeVariants.sortOrder)),
  ]);
  return { rows, variants, name: new Map(rows.map((r) => [r.id, r.name])) };
}

export const DATASETS: Dataset[] = [
  {
    id: "recipes",
    title: "Recipes and sizes",
    description: "Every recipe, one row per size, with menu price and allergens.",
    group: "Recipes",
    capabilities: ["viewRecipes"],
    columns: [
      { key: "recipe", label: "Recipe" },
      { key: "type", label: "Type" },
      { key: "category", label: "Category" },
      { key: "status", label: "Status" },
      { key: "size", label: "Size" },
      { key: "price", label: "Price", type: "money" },
      { key: "allergens", label: "Allergens" },
      { key: "version", label: "Version", type: "number" },
      { key: "updated", label: "Updated", type: "datetime" },
    ],
    load: async () => {
      const [{ rows, variants }, edges, itemRows] = await Promise.all([
        recipeRows(),
        loadEdges(),
        db.select({ id: items.id, allergens: items.allergens }).from(items),
      ]);
      const allergensOf = new Map(itemRows.map((i) => [i.id, i.allergens]));
      const memo = new Map<string, Set<string>>();
      return rows.flatMap((r) => {
        const allergens = sortAllergens(rollUpAllergens(r.id, edges, allergensOf, memo)).join(", ");
        return variants
          .filter((v) => v.recipeId === r.id)
          .map((v) => ({
            recipe: r.name,
            type: r.type,
            category: r.category,
            status: r.status,
            size: v.name,
            price: v.price,
            allergens,
            version: r.version,
            updated: ms(r.updatedAt),
          }));
      });
    },
  },
  {
    id: "recipe-ingredients",
    title: "Recipe ingredients",
    description: "What goes into each recipe, per size.",
    group: "Recipes",
    capabilities: ["viewRecipes"],
    columns: [
      { key: "recipe", label: "Recipe" },
      { key: "size", label: "Size" },
      { key: "ingredient", label: "Ingredient" },
      { key: "kind", label: "Kind" },
      { key: "amount", label: "Amount", type: "number" },
      { key: "unit", label: "Unit" },
      { key: "note", label: "Note" },
    ],
    load: async () => {
      const [{ name, variants }, comps, amounts, itemRows] = await Promise.all([
        recipeRows(),
        db.select().from(recipeComponents).orderBy(asc(recipeComponents.sortOrder)),
        db.select().from(componentAmounts),
        db.select({ id: items.id, name: items.name }).from(items),
      ]);
      const itemName = new Map(itemRows.map((i) => [i.id, i.name]));
      const variantOf = new Map(variants.map((v) => [v.id, v]));
      const compOf = new Map(comps.map((c) => [c.id, c]));
      return amounts
        .map((a) => {
          const c = compOf.get(a.componentId)!;
          const v = variantOf.get(a.variantId);
          const row = {
            recipe: name.get(c.recipeId) ?? "",
            size: v?.name ?? "",
            ingredient: c.itemId ? (itemName.get(c.itemId) ?? "") : (name.get(c.subRecipeId ?? "") ?? ""),
            kind: c.itemId ? "item" : "recipe",
            amount: a.quantity,
            unit: c.unit,
            note: c.note,
          };
          return { order: `${name.get(c.recipeId)}|${v?.sortOrder ?? 0}|${c.sortOrder}`, row };
        })
        .sort((x, y) => x.order.localeCompare(y.order))
        .map((x) => x.row);
    },
  },
  {
    id: "recipe-costs",
    title: "Recipe costs and margins",
    description: "Cost per serving, food cost % and margin for every size, from current vendor prices.",
    group: "Recipes",
    capabilities: ["seeCosts"],
    features: ["vendors"],
    columns: [
      { key: "recipe", label: "Recipe" },
      { key: "size", label: "Size" },
      { key: "price", label: "Price", type: "money" },
      { key: "cost", label: "Cost per serving", type: "money" },
      { key: "costRatio", label: "Food cost %", type: "percent" },
      { key: "margin", label: "Margin %", type: "percent" },
      { key: "complete", label: "All ingredients priced", type: "bool" },
    ],
    load: async () => {
      const [{ rows, variants }, costs] = await Promise.all([recipeRows(), computeAllRecipeCosts()]);
      const variantName = new Map(variants.map((v) => [v.id, v.name]));
      return rows
        .filter((r) => r.status !== "archived")
        .flatMap((r) =>
          (costs[r.id]?.variants ?? []).map((v) => ({
            recipe: r.name,
            size: variantName.get(v.variantId) ?? "",
            price: v.price,
            cost: round(v.costPerServing),
            costRatio: round(v.costRatio),
            margin: round(v.margin),
            complete: v.complete,
          })),
        );
    },
  },
  {
    id: "items",
    title: "Items",
    description: "Ingredients, packaging and retail goods.",
    group: "Stock",
    capabilities: ["manageStock", "seeCosts"],
    features: ["vendors", "inventory"],
    columns: [
      { key: "item", label: "Item" },
      { key: "category", label: "Category" },
      { key: "unit", label: "Unit" },
      { key: "allergens", label: "Allergens" },
      { key: "free", label: "Not costed", type: "bool" },
      { key: "archived", label: "Archived", type: "bool" },
      { key: "notes", label: "Notes" },
    ],
    load: async () =>
      (await db.select().from(items).orderBy(asc(items.name))).map((i) => ({
        item: i.name,
        category: i.category,
        unit: i.unit,
        allergens: i.allergens.join(", "),
        free: i.costExempt,
        archived: i.archived,
        notes: i.notes ?? "",
      })),
  },
  {
    id: "vendors",
    title: "Vendors",
    description: "Suppliers, reps, account numbers and order days.",
    group: "Stock",
    capabilities: ["manageStock", "seeCosts"],
    features: ["vendors", "inventory"],
    columns: [
      { key: "vendor", label: "Vendor" },
      { key: "rep", label: "Rep" },
      { key: "phone", label: "Phone" },
      { key: "email", label: "Email" },
      { key: "account", label: "Account number" },
      { key: "orderDays", label: "Order days" },
      { key: "cutoff", label: "Cutoff" },
      { key: "deliveryDays", label: "Delivery days" },
      { key: "minimum", label: "Minimum order", type: "money" },
      { key: "terms", label: "Payment terms" },
      { key: "archived", label: "Archived", type: "bool" },
    ],
    load: async () =>
      (await db.select().from(vendors).orderBy(asc(vendors.name))).map((v) => ({
        vendor: v.name,
        rep: v.repName,
        phone: v.phone,
        email: v.email,
        account: v.accountNumber,
        orderDays: v.orderDays.join(" "),
        cutoff: v.cutoffTime ?? "",
        deliveryDays: v.deliveryDays.join(" "),
        minimum: v.minimumOrder,
        terms: v.paymentTerms,
        archived: v.archived,
      })),
  },
  {
    id: "vendor-prices",
    title: "Vendor prices",
    description: "Each pack you buy, its price and the cost per unit.",
    group: "Stock",
    capabilities: ["seeCosts"],
    features: ["vendors", "inventory"],
    columns: [
      { key: "vendor", label: "Vendor" },
      { key: "item", label: "Item" },
      { key: "sku", label: "SKU" },
      { key: "pack", label: "Pack" },
      { key: "baseQty", label: "Pack size", type: "number" },
      { key: "unit", label: "Unit" },
      { key: "packPrice", label: "Pack price", type: "money" },
      { key: "unitCost", label: "Cost per unit", type: "money" },
      { key: "preferred", label: "Preferred", type: "bool" },
    ],
    load: async () => {
      const rows = await db
        .select({ vi: vendorItems, vendor: vendors.name, item: items.name, unit: items.unit })
        .from(vendorItems)
        .innerJoin(vendors, eq(vendors.id, vendorItems.vendorId))
        .innerJoin(items, eq(items.id, vendorItems.itemId))
        .orderBy(asc(items.name), asc(vendors.name));
      return rows.map(({ vi, vendor, item, unit }) => ({
        vendor,
        item,
        sku: vi.sku,
        pack: `${vi.packCount > 1 ? `${vi.packCount} × ` : ""}${vi.innerSize} ${vi.innerUnit}`,
        baseQty: vi.baseQty,
        unit,
        packPrice: vi.packPrice,
        unitCost: round(vi.baseQty > 0 ? vi.packPrice / vi.baseQty : null, 5),
        preferred: vi.preferred,
      }));
    },
  },
  {
    id: "price-history",
    title: "Price history",
    description: "Every price change recorded for each vendor pack.",
    group: "Stock",
    capabilities: ["seeCosts"],
    features: ["vendors", "inventory"],
    columns: [
      { key: "recorded", label: "Recorded", type: "datetime" },
      { key: "vendor", label: "Vendor" },
      { key: "item", label: "Item" },
      { key: "price", label: "Pack price", type: "money" },
    ],
    load: async () =>
      (
        await db
          .select({ p: vendorItemPrices, vendor: vendors.name, item: items.name })
          .from(vendorItemPrices)
          .innerJoin(vendorItems, eq(vendorItems.id, vendorItemPrices.vendorItemId))
          .innerJoin(vendors, eq(vendors.id, vendorItems.vendorId))
          .innerJoin(items, eq(items.id, vendorItems.itemId))
          .orderBy(desc(vendorItemPrices.recordedAt))
      ).map(({ p, vendor, item }) => ({ recorded: ms(p.recordedAt), vendor, item, price: p.price })),
  },
  {
    id: "counts",
    title: "Stock counts",
    description: "Every line of every inventory count.",
    group: "Stock",
    capabilities: ["countInventory", "seeCosts"],
    features: ["inventory"],
    columns: [
      { key: "date", label: "Date", type: "date" },
      { key: "status", label: "Status" },
      { key: "item", label: "Item" },
      { key: "quantity", label: "Counted", type: "number" },
      { key: "countUnit", label: "Count unit" },
      { key: "baseQty", label: "In base units", type: "number" },
      { key: "unit", label: "Base unit" },
      { key: "by", label: "Counted by" },
    ],
    load: async () =>
      (
        await db
          .select({ l: inventoryCountLines, c: inventoryCounts, item: items.name, unit: items.unit })
          .from(inventoryCountLines)
          .innerJoin(inventoryCounts, eq(inventoryCounts.id, inventoryCountLines.countId))
          .innerJoin(items, eq(items.id, inventoryCountLines.itemId))
          .orderBy(desc(inventoryCounts.date), asc(items.name))
      ).map(({ l, c, item, unit }) => ({
        date: c.date,
        status: c.completedAt ? "done" : "in progress",
        item,
        quantity: l.quantity,
        countUnit: l.countUnit,
        baseQty: round(l.baseQty),
        unit,
        by: l.countedBy,
      })),
  },
  {
    id: "orders",
    title: "Orders",
    description: "Purchase order lines with what was ordered and received.",
    group: "Stock",
    capabilities: ["draftOrders", "seeCosts"],
    features: ["inventory"],
    columns: [
      { key: "orderDate", label: "Order date", type: "date" },
      { key: "vendor", label: "Vendor" },
      { key: "status", label: "Status" },
      { key: "item", label: "Item" },
      { key: "sku", label: "SKU" },
      { key: "pack", label: "Pack" },
      { key: "ordered", label: "Packs ordered", type: "number" },
      { key: "received", label: "Packs received", type: "number" },
      { key: "packPrice", label: "Pack price", type: "money" },
      { key: "total", label: "Line total", type: "money" },
      { key: "receivedAt", label: "Received", type: "datetime" },
      { key: "receivedBy", label: "Received by" },
    ],
    load: async () =>
      (
        await db
          .select({ l: purchaseOrderLines, po: purchaseOrders, vendor: vendors.name })
          .from(purchaseOrderLines)
          .innerJoin(purchaseOrders, eq(purchaseOrders.id, purchaseOrderLines.poId))
          .innerJoin(vendors, eq(vendors.id, purchaseOrders.vendorId))
          .orderBy(desc(purchaseOrders.orderDate), asc(purchaseOrderLines.sortOrder))
      ).map(({ l, po, vendor }) => ({
        orderDate: po.orderDate,
        vendor,
        status: po.status,
        item: l.itemName,
        sku: l.sku,
        pack: l.packDescription,
        ordered: l.packsOrdered,
        received: l.packsReceived,
        packPrice: l.packPrice,
        total: round((l.packsReceived ?? l.packsOrdered) * l.packPrice, 2),
        receivedAt: ms(po.receivedAt),
        receivedBy: po.receivedBy,
      })),
  },
  {
    id: "waste",
    title: "Waste log",
    description: "Everything thrown out or given away, with the reason and value.",
    group: "Stock",
    capabilities: ["deleteWaste", "seeCosts"],
    features: ["inventory"],
    columns: [
      { key: "date", label: "Date", type: "date" },
      { key: "what", label: "Item or recipe" },
      { key: "quantity", label: "Quantity", type: "number" },
      { key: "unit", label: "Unit" },
      { key: "reason", label: "Reason" },
      { key: "value", label: "Value", type: "money" },
      { key: "note", label: "Note" },
      { key: "by", label: "Recorded by" },
    ],
    load: async () =>
      (await db.select().from(wasteEntries).orderBy(desc(wasteEntries.date), desc(wasteEntries.createdAt))).map((w) => ({
        date: w.date,
        what: w.name,
        quantity: w.quantity,
        unit: w.unit,
        reason: w.reason,
        value: round(w.value, 2),
        note: w.note,
        by: w.recordedBy,
      })),
  },
  {
    id: "checklist-log",
    title: "Checklist and temperature log",
    description: "Every checklist item recorded, with readings and corrective actions.",
    group: "Playbook",
    capabilities: ["editPlaybook", "viewReports"],
    features: ["checklists"],
    columns: [
      { key: "date", label: "Date", type: "date" },
      { key: "checklist", label: "Checklist" },
      { key: "item", label: "Item" },
      { key: "done", label: "Done", type: "bool" },
      { key: "reading", label: "Reading", type: "number" },
      { key: "unit", label: "Unit" },
      { key: "limits", label: "Limits" },
      { key: "outOfRange", label: "Out of range", type: "bool" },
      { key: "action", label: "Corrective action" },
      { key: "text", label: "Notes" },
      { key: "by", label: "Recorded by" },
      { key: "at", label: "Recorded at", type: "datetime" },
    ],
    load: async () =>
      (
        await db
          .select({ r: checklistResults, run: checklistRuns, checklist: checklists.name })
          .from(checklistResults)
          .innerJoin(checklistRuns, eq(checklistRuns.id, checklistResults.runId))
          .innerJoin(checklists, eq(checklists.id, checklistRuns.checklistId))
          .orderBy(desc(checklistRuns.date), asc(checklists.sortOrder), asc(checklistResults.recordedAt))
      ).map(({ r, run, checklist }) => ({
        date: run.date,
        checklist,
        item: r.label,
        done: r.kind === "check" ? r.done : null,
        reading: r.value,
        unit: r.unit,
        limits: r.min != null || r.max != null ? `${r.min ?? ""}–${r.max ?? ""}` : "",
        outOfRange: r.outOfRange,
        action: r.note,
        text: r.text,
        by: r.recordedBy,
        at: ms(r.recordedAt),
      })),
  },
  {
    id: "procedures",
    title: "Procedures",
    description: "Every procedure with its steps.",
    group: "Playbook",
    capabilities: ["viewPlaybook"],
    features: ["procedures"],
    columns: [
      { key: "procedure", label: "Procedure" },
      { key: "category", label: "Category" },
      { key: "status", label: "Status" },
      { key: "version", label: "Version", type: "number" },
      { key: "step", label: "Step", type: "number" },
      { key: "text", label: "Instruction" },
      { key: "note", label: "Note" },
    ],
    load: async () => {
      const [list, steps] = await Promise.all([
        db.select().from(sops).orderBy(asc(sops.title)),
        db.select().from(sopSteps).orderBy(asc(sopSteps.sortOrder)),
      ]);
      return list.flatMap((s) =>
        steps
          .filter((st) => st.sopId === s.id)
          .map((st, i) => ({
            procedure: s.title,
            category: s.category,
            status: s.status,
            version: s.version,
            step: i + 1,
            text: st.text,
            note: st.note,
            timer_seconds: st.timerSeconds ?? "",
          })),
      );
    },
  },
  {
    id: "equipment",
    title: "Equipment",
    description: "Machines with serial numbers, warranties and service contacts.",
    group: "Playbook",
    capabilities: ["manageEquipment"],
    features: ["upkeep"],
    columns: [
      { key: "name", label: "Name" },
      { key: "kind", label: "Kind" },
      { key: "make", label: "Make" },
      { key: "model", label: "Model" },
      { key: "serial", label: "Serial number" },
      { key: "purchased", label: "Purchased", type: "date" },
      { key: "warranty", label: "Warranty until", type: "date" },
      { key: "service", label: "Service company" },
      { key: "servicePhone", label: "Service phone" },
      { key: "archived", label: "Archived", type: "bool" },
    ],
    load: async () =>
      (await db.select().from(equipment).orderBy(asc(equipment.name))).map((e) => ({
        name: e.name,
        kind: e.kind,
        make: e.make,
        model: e.model,
        serial: e.serialNumber,
        purchased: e.purchaseDate,
        warranty: e.warrantyUntil,
        service: e.serviceName,
        servicePhone: e.servicePhone,
        archived: e.archived,
      })),
  },
  {
    id: "maintenance",
    title: "Maintenance and repairs",
    description: "Every maintenance job and repair, with cost.",
    group: "Playbook",
    capabilities: ["manageEquipment"],
    features: ["upkeep"],
    columns: [
      { key: "date", label: "Date", type: "date" },
      { key: "equipment", label: "Equipment" },
      { key: "kind", label: "Kind" },
      { key: "description", label: "Description" },
      { key: "cost", label: "Cost", type: "money" },
      { key: "resolved", label: "Resolved", type: "bool" },
      { key: "by", label: "Recorded by" },
    ],
    load: async () =>
      (
        await db
          .select({ m: maintenanceLogs, equipment: equipment.name })
          .from(maintenanceLogs)
          .innerJoin(equipment, eq(equipment.id, maintenanceLogs.equipmentId))
          .orderBy(desc(maintenanceLogs.date))
      ).map(({ m, equipment: name }) => ({
        date: m.date,
        equipment: name,
        kind: m.kind,
        description: m.description,
        cost: m.cost,
        resolved: m.resolved,
        by: m.recordedBy,
      })),
  },
  {
    id: "compliance",
    title: "Permits and certificates",
    description: "Permits, licences, insurance and certificates with expiry dates.",
    group: "Playbook",
    capabilities: ["manageCompliance"],
    features: ["upkeep"],
    columns: [
      { key: "name", label: "Name" },
      { key: "kind", label: "Kind" },
      { key: "holder", label: "Holder" },
      { key: "reference", label: "Reference" },
      { key: "issued", label: "Issued", type: "date" },
      { key: "expires", label: "Expires", type: "date" },
      { key: "archived", label: "Archived", type: "bool" },
    ],
    load: async () =>
      (await db.select().from(complianceItems).orderBy(asc(complianceItems.expiresDate))).map((c) => ({
        name: c.name,
        kind: c.kind,
        holder: c.holder,
        reference: c.reference,
        issued: c.issuedDate,
        expires: c.expiresDate,
        archived: c.archived,
      })),
  },
  {
    id: "training",
    title: "Training progress",
    description: "Each trainee's steps, when they learned them and who signed them off.",
    group: "Team",
    capabilities: ["manageTraining"],
    features: ["training"],
    columns: [
      { key: "person", label: "Person" },
      { key: "path", label: "Training path" },
      { key: "step", label: "Step" },
      { key: "learned", label: "Learned", type: "datetime" },
      { key: "signedOff", label: "Signed off", type: "datetime" },
      { key: "signedOffBy", label: "Signed off by" },
    ],
    load: async () => {
      const [assignments, steps, progress] = await Promise.all([
        db
          .select({ a: trainingAssignments, path: trainingPaths.name, person: users.name })
          .from(trainingAssignments)
          .innerJoin(trainingPaths, eq(trainingPaths.id, trainingAssignments.pathId))
          .innerJoin(users, eq(users.id, trainingAssignments.userId))
          .orderBy(asc(users.name), asc(trainingPaths.name)),
        db.select().from(trainingSteps).orderBy(asc(trainingSteps.sortOrder)),
        db.select().from(trainingProgress),
      ]);
      const progressOf = new Map(progress.map((p) => [`${p.assignmentId}|${p.stepId}`, p]));
      return assignments.flatMap(({ a, path, person }) =>
        steps
          .filter((s) => s.pathId === a.pathId)
          .map((s) => {
            const p = progressOf.get(`${a.id}|${s.id}`);
            return {
              person,
              path,
              step: s.title || s.kind,
              learned: ms(p?.learnedAt),
              signedOff: ms(p?.signedOffAt),
              signedOffBy: p?.signedOffBy ?? "",
            };
          }),
      );
    },
  },
  {
    id: "sales",
    title: "Sales",
    description: "Imported POS sales lines and the recipe each is matched to.",
    group: "Sales",
    capabilities: ["viewReports"],
    features: ["sales"],
    columns: [
      { key: "date", label: "Date", type: "date" },
      { key: "item", label: "POS item" },
      { key: "variant", label: "POS variant" },
      { key: "quantity", label: "Quantity", type: "number" },
      { key: "net", label: "Net sales", type: "money" },
      { key: "recipe", label: "Matched recipe" },
    ],
    load: async () => {
      const [lines, maps, { name }] = await Promise.all([
        db.select().from(salesLines).orderBy(desc(salesLines.date), asc(salesLines.posItem)),
        db.select().from(posMappings),
        recipeRows(),
      ]);
      const recipeFor = new Map(maps.map((m) => [m.posKey, m.ignored ? "(ignored)" : (name.get(m.recipeId ?? "") ?? "")]));
      return lines.map((l) => ({
        date: l.date,
        item: l.posItem,
        variant: l.posVariant,
        quantity: l.quantity,
        net: l.netSales,
        recipe: recipeFor.get(posKey(l.posItem, l.posVariant)) ?? "",
      }));
    },
  },
  {
    id: "time-entries",
    title: "Time clock",
    description: "Every shift clocked, with breaks, hours worked and any manager edits.",
    group: "Team",
    capabilities: ["manageTime"],
    features: ["timeclock"],
    columns: [
      { key: "person", label: "Person" },
      { key: "clockIn", label: "Clock in", type: "datetime" },
      { key: "clockOut", label: "Clock out", type: "datetime" },
      { key: "breakMinutes", label: "Break (minutes)", type: "number" },
      { key: "hours", label: "Hours worked", type: "number" },
      { key: "editedBy", label: "Edited by" },
      { key: "editNote", label: "Edit reason" },
    ],
    load: async () =>
      (
        await db
          .select({ e: timeEntries, person: users.name })
          .from(timeEntries)
          .innerJoin(users, eq(users.id, timeEntries.userId))
          .orderBy(desc(timeEntries.clockIn))
      ).map(({ e, person }) => ({
        person,
        clockIn: ms(e.clockIn),
        clockOut: ms(e.clockOut),
        breakMinutes: e.breakMinutes,
        hours: e.clockOut
          ? round((e.clockOut.getTime() - e.clockIn.getTime()) / 3_600_000 - e.breakMinutes / 60, 2)
          : null,
        editedBy: e.editedBy,
        editNote: e.editNote,
      })),
  },
  {
    id: "team",
    title: "Team",
    description: "Everyone who can sign in. Passwords and PINs are never exported.",
    group: "Team",
    capabilities: ["manageTeam"],
    columns: [
      { key: "name", label: "Name" },
      { key: "role", label: "Role" },
      { key: "email", label: "Email" },
      { key: "active", label: "Active", type: "bool" },
      { key: "language", label: "Language" },
      { key: "lastSignIn", label: "Last sign-in", type: "datetime" },
    ],
    load: async () =>
      (await db.select().from(users).orderBy(asc(users.name))).map((u) => ({
        name: u.name,
        role: u.role,
        email: u.email ?? "",
        active: u.active,
        language: u.locale ?? "",
        lastSignIn: ms(u.lastSignInAt),
      })),
  },
];

export function datasetAllowed(d: Dataset, can: Record<Capability, boolean>, on: FeatureSet) {
  return d.capabilities.some((c) => can[c]) && (!d.features || d.features.some((f) => on[f]));
}

export function getDataset(id: string) {
  return DATASETS.find((d) => d.id === id) ?? null;
}

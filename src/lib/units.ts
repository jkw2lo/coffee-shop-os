/**
 * Unit conversion for recipes, packs and costing. Standard units convert
 * within their dimension (mass, volume, count). Shops can define their own
 * units in terms of a standard one, e.g. 1 pump = 7.5 ml.
 */

export type Dimension = "mass" | "volume" | "count";

type StandardUnit = { dimension: Dimension; factor: number; label: string };

/** Factors are relative to the base unit of each dimension: g, ml, each. */
const STANDARD: Record<string, StandardUnit> = {
  g: { dimension: "mass", factor: 1, label: "g" },
  kg: { dimension: "mass", factor: 1000, label: "kg" },
  oz: { dimension: "mass", factor: 28.349523125, label: "oz" },
  lb: { dimension: "mass", factor: 453.59237, label: "lb" },
  ml: { dimension: "volume", factor: 1, label: "ml" },
  l: { dimension: "volume", factor: 1000, label: "L" },
  "fl oz": { dimension: "volume", factor: 29.5735295625, label: "fl oz" },
  tsp: { dimension: "volume", factor: 4.92892159375, label: "tsp" },
  tbsp: { dimension: "volume", factor: 14.78676478125, label: "tbsp" },
  cup: { dimension: "volume", factor: 236.5882365, label: "cup" },
  qt: { dimension: "volume", factor: 946.352946, label: "qt" },
  gal: { dimension: "volume", factor: 3785.411784, label: "gal" },
  each: { dimension: "count", factor: 1, label: "each" },
  dozen: { dimension: "count", factor: 12, label: "dozen" },
};

const ALIASES: Record<string, string> = {
  gram: "g",
  grams: "g",
  kilogram: "kg",
  kilograms: "kg",
  ounce: "oz",
  ounces: "oz",
  lbs: "lb",
  pound: "lb",
  pounds: "lb",
  milliliter: "ml",
  milliliters: "ml",
  millilitre: "ml",
  millilitres: "ml",
  liter: "l",
  liters: "l",
  litre: "l",
  litres: "l",
  floz: "fl oz",
  "fl. oz": "fl oz",
  "fl.oz": "fl oz",
  teaspoon: "tsp",
  teaspoons: "tsp",
  tablespoon: "tbsp",
  tablespoons: "tbsp",
  cups: "cup",
  quart: "qt",
  quarts: "qt",
  gallon: "gal",
  gallons: "gal",
  ea: "each",
  pc: "each",
  pcs: "each",
  piece: "each",
  pieces: "each",
};

export type CustomUnit = { name: string; quantity: number; unit: string };

export function normalizeUnit(unit: string): string {
  const u = unit.trim().toLowerCase().replace(/\s+/g, " ");
  if (ALIASES[u]) return ALIASES[u];
  // Simple plurals of custom units: "pumps" → "pump".
  return u;
}

type Resolved = { dimension: Dimension; factor: number } | { opaque: string };

function resolve(
  unit: string,
  custom: Map<string, CustomUnit>,
  depth = 0,
): Resolved {
  const u = normalizeUnit(unit);
  const std = STANDARD[u];
  if (std) return { dimension: std.dimension, factor: std.factor };
  const c = custom.get(u) ?? (u.endsWith("s") ? custom.get(u.slice(0, -1)) : undefined);
  if (c && depth < 5) {
    const inner = resolve(c.unit, custom, depth + 1);
    if ("dimension" in inner) {
      return { dimension: inner.dimension, factor: inner.factor * c.quantity };
    }
  }
  // Unknown units ("shot", "slice") only convert to themselves.
  return { opaque: u.endsWith("s") && u.length > 3 ? u.slice(0, -1) : u };
}

export function customUnitMap(units: CustomUnit[]): Map<string, CustomUnit> {
  return new Map(units.map((u) => [normalizeUnit(u.name), u]));
}

/**
 * Converts a quantity between units. Returns null when the units can't be
 * compared (e.g. ml → g, or "pump" with no definition → ml).
 */
export function convert(
  quantity: number,
  from: string,
  to: string,
  custom: Map<string, CustomUnit> = new Map(),
): number | null {
  const a = resolve(from, custom);
  const b = resolve(to, custom);
  if ("opaque" in a || "opaque" in b) {
    return "opaque" in a && "opaque" in b && a.opaque === b.opaque ? quantity : null;
  }
  if (a.dimension !== b.dimension) return null;
  return (quantity * a.factor) / b.factor;
}

export function dimensionOf(
  unit: string,
  custom: Map<string, CustomUnit> = new Map(),
): Dimension | null {
  const r = resolve(unit, custom);
  return "dimension" in r ? r.dimension : null;
}

/** Standard units in the same dimension as `unit`, for pickers. */
export function compatibleUnits(
  unit: string,
  custom: Map<string, CustomUnit> = new Map(),
): string[] {
  const dim = dimensionOf(unit, custom);
  if (!dim) return [unit];
  const std = Object.values(STANDARD)
    .filter((s) => s.dimension === dim)
    .map((s) => s.label);
  const customs = [...custom.values()]
    .filter((c) => dimensionOf(c.unit, custom) === dim)
    .map((c) => c.name);
  return [...std, ...customs];
}

/** True for units that count servings, so a 12-each batch is 12 servings. */
export function isCountUnit(unit: string | null | undefined): boolean {
  if (!unit) return false;
  const u = normalizeUnit(unit);
  return (
    STANDARD[u]?.dimension === "count" ||
    ["serving", "servings", "portion", "portions", "slice", "slices", "drink", "drinks", "shot", "shots"].includes(u)
  );
}

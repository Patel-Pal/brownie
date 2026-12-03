export const UNIT_CODES = ["kg", "gram", "litre", "ml", "piece"] as const;
export type UnitCode = (typeof UNIT_CODES)[number];
export type UnitFamily = "mass" | "volume" | "count";

interface UnitMeta {
  label: string;
  family: UnitFamily;
  /** How many base units (grams, millilitres or pieces) one unit represents. */
  factor: number;
}

export const UNIT_META: Record<UnitCode, UnitMeta> = {
  kg: { label: "kg", family: "mass", factor: 1000 },
  gram: { label: "g", family: "mass", factor: 1 },
  litre: { label: "L", family: "volume", factor: 1000 },
  ml: { label: "ml", family: "volume", factor: 1 },
  piece: { label: "pc", family: "count", factor: 1 },
};

export const UNIT_OPTIONS: { value: UnitCode; label: string; family: UnitFamily }[] =
  UNIT_CODES.map((code) => ({
    value: code,
    label: UNIT_META[code].label,
    family: UNIT_META[code].family,
  }));

export function isUnitCode(value: string): value is UnitCode {
  return (UNIT_CODES as readonly string[]).includes(value);
}

export function unitFamily(unit: UnitCode): UnitFamily {
  return UNIT_META[unit].family;
}

export function isSameFamily(a: UnitCode, b: UnitCode): boolean {
  return UNIT_META[a].family === UNIT_META[b].family;
}

export function roundQuantity(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

export function toBaseQuantity(quantity: number, unit: UnitCode): number {
  return roundQuantity(quantity * UNIT_META[unit].factor);
}

export function convertQuantity(quantity: number, from: UnitCode, to: UnitCode): number {
  if (!isSameFamily(from, to)) {
    throw new Error(`Cannot convert ${UNIT_META[from].label} to ${UNIT_META[to].label}.`);
  }
  return roundQuantity((quantity * UNIT_META[from].factor) / UNIT_META[to].factor);
}

function trimNumber(value: number): string {
  return Number(value.toFixed(3)).toString();
}

/** Formats a number with its unit label, e.g. "1.2 kg" or "100 g". */
export function formatStock(quantity: number, unit: UnitCode): string {
  return `${trimNumber(quantity)} ${UNIT_META[unit].label}`;
}

/** Formats a base-unit quantity on a human scale (g -> kg, ml -> L). */
export function formatBaseQuantity(baseQuantity: number, family: UnitFamily): string {
  if (family === "mass") {
    return baseQuantity >= 1000
      ? `${trimNumber(baseQuantity / 1000)} kg`
      : `${trimNumber(baseQuantity)} g`;
  }
  if (family === "volume") {
    return baseQuantity >= 1000
      ? `${trimNumber(baseQuantity / 1000)} L`
      : `${trimNumber(baseQuantity)} ml`;
  }
  return `${trimNumber(baseQuantity)} pc`;
}

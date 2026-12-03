export const INGREDIENT_CATEGORIES = [
  "chocolate",
  "dairy",
  "dry_goods",
  "nuts_spreads",
  "flavouring",
  "eggs_binders",
  "packaging",
  "other",
] as const;

export type IngredientCategory = (typeof INGREDIENT_CATEGORIES)[number];

export const INGREDIENT_CATEGORY_LABELS: Record<IngredientCategory, string> = {
  chocolate: "Chocolate & Cocoa",
  dairy: "Dairy",
  dry_goods: "Dry Goods",
  nuts_spreads: "Nuts & Spreads",
  flavouring: "Flavouring & Salt",
  eggs_binders: "Eggs & Binders",
  packaging: "Packaging",
  other: "Other",
};

export const INGREDIENT_SKU_PREFIX: Record<IngredientCategory, string> = {
  chocolate: "CHC",
  dairy: "DAI",
  dry_goods: "DRY",
  nuts_spreads: "NUT",
  flavouring: "FLV",
  eggs_binders: "EGG",
  packaging: "PKG",
  other: "OTH",
};

export const EXPIRY_WARNING_DAYS = 7;

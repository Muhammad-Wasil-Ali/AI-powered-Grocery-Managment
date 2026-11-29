// Mappings are DRAFT; the owner must review them.
// These names were present in the live PAK response and map to unambiguous FOOD_DB entries.
export const COMMODITY_MAP = {
  "beans(mash)": "Dal Mash",
  eggs: "Farm Eggs",
  "lentils (masur)": "Dal Masoor",
  milk: "Fresh Milk",
  "oil (cooking)": "Cooking Oil",
  poultry: "Chicken",
  sugar: "Sugar",
  "wheat flour": "Wheat Flour",
};

// Amount expressed in a common base unit within each compatible dimension.
export const UNIT_FACTORS = {
  kg: { dimension: "mass", factor: 1000 },
  g: { dimension: "mass", factor: 1 },
  l: { dimension: "volume", factor: 1000 },
  ml: { dimension: "volume", factor: 1 },
  dozen: { dimension: "count", factor: 12 },
  "12 pieces": { dimension: "count", factor: 12 },
  piece: { dimension: "count", factor: 1 },
  pieces: { dimension: "count", factor: 1 },
};

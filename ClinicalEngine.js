const { FOOD_DB, CONDITION_RULES, HARD_BLOCK_KEYWORDS } = require("./ClinicalData");

function normalizeName(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b\d+(?:\.\d+)?\s*(?:kg|kgs|g|gram|grams|mg|ml|l|litre|liter|litres|liters|dozen|pcs|piece|pieces|pack|packs)\b/gi, " ")
    .replace(/\b\d+(?:\.\d+)?\b/g, " ")
    .replace(/[’'`]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function findFood(name) {
  if (name && typeof name === "object" && name.name) {
    const fromName = findFood(name.name);
    if (fromName) return fromName;
  }
  const normalized = normalizeName(name && typeof name === "object" ? name.name : name);
  if (!normalized) return null;
  return FOOD_DB.find((food) =>
    normalizeName(food.name) === normalized ||
    food.aliases.some((alias) => normalizeName(alias) === normalized)
  ) || null;
}

function keywordReasons(name, food, conditions) {
  const names = [name, ...(food ? [food.name, ...food.aliases] : [])]
    .map(normalizeName).filter(Boolean);
  const reasons = [];
  for (const condition of conditions) {
    for (const keyword of HARD_BLOCK_KEYWORDS[condition] || []) {
      const normalizedKeyword = normalizeName(keyword);
      if (names.some((candidate) => (` ${candidate} `).includes(` ${normalizedKeyword} `))) {
        reasons.push(`${condition}: safety keyword “${keyword}”`);
      }
    }
  }
  return [...new Set(reasons)];
}

function isFoodAllowed(foodNameOrEntry, conditions = ["normal"]) {
  const food = findFood(foodNameOrEntry);
  const originalName = typeof foodNameOrEntry === "string"
    ? foodNameOrEntry
    : foodNameOrEntry && foodNameOrEntry.name;
  const selected = Array.isArray(conditions) ? conditions : [];
  const diseases = selected.filter((condition) => condition !== "normal");
  const reasons = keywordReasons(originalName, food, selected);
  if (!food && diseases.length) {
    return { allowed: false, reasons: [...reasons, "no nutrition data"] };
  }
  if (reasons.length) return { allowed: false, reasons };
  if (!food) return { allowed: true, reasons: [] };

  for (const condition of diseases) {
    const rule = CONDITION_RULES[condition];
    if (!rule) continue;
    const block = rule.block;
    const add = (why) => reasons.push(`${condition}: ${why}`);
    if (block.addedSugar && food.addedSugar) add("added sugar");
    if (block.sugar_g_gt !== undefined && food.sugar_g > block.sugar_g_gt) add(`sugar above ${block.sugar_g_gt} g/100 g`);
    if (block.glycemic && food.glycemic === block.glycemic) add(`high glycemic rating`);
    if (block.satFat_g_gt !== undefined && food.satFat_g > block.satFat_g_gt) add(`saturated fat above ${block.satFat_g_gt} g/100 g`);
    if (block.cholesterol_mg_gt !== undefined && food.cholesterol_mg > block.cholesterol_mg_gt) add(`cholesterol above ${block.cholesterol_mg_gt} mg/100 g`);
    if (block.transFat && food.transFat) add("trans fat");
    if (block.sodium_mg_gt !== undefined && food.sodium_mg > block.sodium_mg_gt) add(`sodium above ${block.sodium_mg_gt} mg/100 g`);
    if (block.processed && food.processed) add("processed food");
  }
  return { allowed: reasons.length === 0, reasons: [...new Set(reasons)] };
}

function scoreCondition(food, condition) {
  if (condition === "normal") {
    const nutrient = Math.min(60, food.fiber_g * 5) + Math.min(20, food.protein_g * 0.8);
    const variety = ["vegetable", "fruit", "legume", "nuts", "fish", "dairy", "grain", "meat", "protein"].includes(food.group) ? 20 : 0;
    return Math.min(100, Math.round(nutrient + variety));
  }
  const prefer = (CONDITION_RULES[condition] || {}).prefer || {};
  let score = 50;
  if (prefer.fiber_g_min) score += Math.min(25, food.fiber_g * 5);
  if (prefer.glycemic === "low") score += food.glycemic === "low" ? 20 : food.glycemic === "medium" ? 8 : 0;
  if (prefer.groups) score += prefer.groups.includes(food.group) ? 20 : 0;
  if (prefer.vegetableFruit) score += ["vegetable", "fruit"].includes(food.group) ? 20 : 0;
  if (prefer.potassiumRich) score += ["vegetable", "fruit", "legume"].includes(food.group) ? 10 : 0;
  if (prefer.lowFatDairy) score += food.group === "dairy" && food.satFat_g <= 1.5 ? 15 : 0;
  return Math.max(0, Math.min(100, Math.round(score)));
}

function healthScore(foodNameOrEntry, conditions = ["normal"]) {
  const result = isFoodAllowed(foodNameOrEntry, conditions);
  if (!result.allowed) return 0;
  const food = findFood(foodNameOrEntry);
  if (!food) return 50;
  const selected = (Array.isArray(conditions) ? conditions : []).filter((condition) => CONDITION_RULES[condition]);
  const active = selected.length ? selected : ["normal"];
  return Math.round(active.reduce((sum, condition) => sum + scoreCondition(food, condition), 0) / active.length);
}

function filterAndRank(items, conditions = ["normal"]) {
  const allowedItems = [];
  const removed = [];
  for (const item of items || []) {
    const verdict = isFoodAllowed(item, conditions);
    const annotated = { ...item, allowed: verdict.allowed, healthScore: healthScore(item, conditions), reasons: verdict.reasons };
    (verdict.allowed ? allowedItems : removed).push(annotated);
  }
  allowedItems.sort((a, b) => b.healthScore - a.healthScore);
  return { items: allowedItems, removed };
}

module.exports = { normalizeName, findFood, isFoodAllowed, healthScore, filterAndRank };

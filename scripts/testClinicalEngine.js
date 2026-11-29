const assert = require("node:assert/strict");
const { FOOD_DB, CONDITION_RULES } = require("../ClinicalData");
const { isFoodAllowed, findFood, filterAndRank } = require("../ClinicalEngine");

for (const food of FOOD_DB) {
  for (const field of ["energy_kcal", "sugar_g", "sodium_mg", "satFat_g", "cholesterol_mg", "fiber_g", "carbs_g", "protein_g"]) {
    assert.equal(Number.isFinite(food[field]), true, `${food.name} needs numeric ${field}`);
  }
  assert.equal(typeof food.addedSugar, "boolean");
  assert.equal(typeof food.transFat, "boolean");
  assert.equal(typeof food.processed, "boolean");
  assert.ok(food.aliases.every((alias) => alias === alias.toLowerCase()), `${food.name} aliases must be lowercase`);
}

for (const term of ["sugar", "cheeni", "gur", "jaggery", "honey"]) {
  assert.equal(isFoodAllowed(term, ["diabetic"]).allowed, false, `${term} must be blocked for diabetic`);
}
for (const term of ["salt", "pickle", "achar"]) {
  assert.equal(isFoodAllowed(term, ["bp"]).allowed, false, `${term} must be blocked for bp`);
}
for (const term of ["ghee", "butter", "vanaspati"]) {
  for (const condition of ["cholesterol", "cardio"]) {
    assert.equal(isFoodAllowed(term, [condition]).allowed, false, `${term} must be blocked for ${condition}`);
  }
}

// Eggs pass the diabetic rule but fail the BP sodium draft limit; combined selection is AND.
assert.equal(isFoodAllowed("eggs", ["diabetic"]).allowed, true);
assert.equal(isFoodAllowed("eggs", ["bp"]).allowed, false);
assert.equal(isFoodAllowed("eggs", ["diabetic", "bp"]).allowed, false);
for (const food of FOOD_DB) {
  const verdict = isFoodAllowed(food, ["diabetic", "cholesterol", "bp", "cardio"]);
  if (verdict.allowed) {
    for (const condition of ["diabetic", "cholesterol", "bp", "cardio"]) {
      assert.equal(isFoodAllowed(food, [condition]).allowed, true, `${food.name} must pass ${condition}`);
    }
  }
}

assert.equal(isFoodAllowed("food not in database", ["diabetic"]).allowed, false);
assert.deepEqual(isFoodAllowed("food not in database", ["diabetic"]).reasons, ["no nutrition data"]);
assert.equal(isFoodAllowed("food not in database", ["normal"]).allowed, true);
for (const staple of ["atta", "rice", "daal", "milk", "eggs", "spinach", "tomato"]) {
  assert.equal(isFoodAllowed(staple, ["normal"]).allowed, true, `${staple} should be allowed for Normal`);
}

assert.ok(FOOD_DB.length >= 120, "Expanded FOOD_DB should include at least 120 entries");
for (const food of FOOD_DB) {
  assert.ok(food.unit, `${food.name} needs a purchase unit`);
  assert.ok(Number.isFinite(food.fallbackPricePKR) && food.fallbackPricePKR > 0, `${food.name} needs a fallback price`);
  assert.ok(Number.isFinite(food.monthlyUnitsPerPerson), `${food.name} needs a monthly cap`);
}

assert.equal(findFood("Wheat Flour (Atta) 1 kg").name, "Wheat Flour");
const ranked = filterAndRank([{ name: "spinach", price: "100 PKR" }, { name: "unknown", price: "50 PKR" }], ["diabetic"]);
assert.equal(ranked.items.length, 1);
assert.equal(ranked.items[0].price, "100 PKR");
assert.equal(ranked.items[0].allowed, true);
assert.equal(ranked.removed[0].reasons[0], "no nutrition data");
assert.deepEqual(Object.keys(CONDITION_RULES), ["diabetic", "cholesterol", "bp", "cardio", "normal"]);

console.log(`Clinical engine checks passed (${FOOD_DB.length} food entries).`);

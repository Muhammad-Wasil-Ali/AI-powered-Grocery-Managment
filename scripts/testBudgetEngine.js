const assert = require("node:assert/strict");
const { FOOD_DB } = require("../ClinicalData");
const { isFoodAllowed } = require("../ClinicalEngine");
const { buildGroceryList, ESSENTIAL_GROUPS } = require("../BudgetEngine");

const conditionSets = [
  ["normal"], ["diabetic"], ["cholesterol"], ["bp"], ["cardio"],
  ["diabetic", "cholesterol", "bp", "cardio"],
];
const cases = [];
for (const conditions of conditionSets) {
  for (const familySize of [1, 3, 5, 8]) {
    cases.push({ budget: 20000, familySize, conditions, priceMap: {} });
  }
  cases.push({ budget: 5000, familySize: 8, conditions, priceMap: {} });
}

const spend = (items) => items.reduce((sum, item) => sum + item.price * item.quantity, 0);
const units = (items) => items.reduce((sum, item) => sum + item.quantity, 0);
const familyTable = new Map();
console.log("Conditions                          Family  Budget  Items  Units  Spend %");
console.log("------------------------------------------------------------------------");

for (const input of cases) {
  const result = buildGroceryList(input);
  const total = spend(result.items);
  const percentage = total / input.budget;
  const allAtCap = result.items.every((item) => {
    const food = FOOD_DB.find((entry) => entry.name === item.name);
    const cap = Math.max(1, Math.ceil(food.monthlyUnitsPerPerson * input.familySize * 1.5));
    return item.quantity >= cap;
  });
  const label = input.conditions.join("+");

  assert.ok(total <= input.budget + 1e-7, `${label}, family ${input.familySize} exceeded budget`);
  assert.ok(percentage >= 0.90 - 1e-7 || allAtCap, `${label}, family ${input.familySize} used ${(percentage * 100).toFixed(2)}% and not all items are capped`);
  for (const item of result.items) {
    for (const condition of input.conditions) {
      assert.equal(isFoodAllowed(item.name, [condition]).allowed, true, `${item.name} is blocked for ${condition}`);
    }
  }

  if (input.budget === 20000) {
    if (!familyTable.has(label)) familyTable.set(label, new Map());
    familyTable.get(label).set(input.familySize, result);
  }
  console.log(`${label.padEnd(35)} ${String(input.familySize).padStart(6)} ${String(input.budget).padStart(7)} ${String(result.items.length).padStart(6)} ${String(units(result.items)).padStart(6)} ${(percentage * 100).toFixed(2).padStart(7)}%`);
}

for (const conditions of conditionSets) {
  const label = conditions.join("+");
  const familyResults = familyTable.get(label);
  let previousUnits = -1;
  let previousItems = Infinity;
  for (const familySize of [1, 3, 5, 8]) {
    const result = familyResults.get(familySize);
    const totalUnits = units(result.items);
    assert.ok(totalUnits >= previousUnits, `${label}: quantity units fell at family ${familySize}`);
    assert.ok(result.items.length <= previousItems, `${label}: distinct items increased at family ${familySize}`);
    previousUnits = totalUnits;
    previousItems = result.items.length;
  }
  assert.notDeepEqual(
    familyResults.get(5).items,
    familyResults.get(1).items,
    `${label}: family 5 and family 1 should have different quantities/list`
  );
}

assert.ok(familyTable.get("normal").get(1).items.length >= 60);
for (const conditions of conditionSets.slice(1)) assert.ok(familyTable.get(conditions.join("+")).get(1).items.length >= 30);

const familyFiveNormal = familyTable.get("normal").get(5).items;
for (const group of ESSENTIAL_GROUPS) {
  const hasAllowedFood = FOOD_DB.some((food) => group.groups.includes(food.group) && isFoodAllowed(food, ["normal"]).allowed);
  if (hasAllowedFood) assert.ok(familyFiveNormal.some((item) => group.groups.includes(item.group)), `family 5 Normal missing ${group.name}`);
}

for (const conditions of conditionSets) {
  const lowBudget = buildGroceryList({ budget: 5000, familySize: 8, conditions, priceMap: {} });
  assert.ok(lowBudget.items.length > 0, `${conditions.join("+")} low-budget list should not be empty`);
  assert.ok(spend(lowBudget.items) <= 5000 + 1e-7);
  for (const group of ESSENTIAL_GROUPS) {
    const affordable = FOOD_DB.some((food) => {
      if (!group.groups.includes(food.group) || !isFoodAllowed(food, conditions).allowed) return false;
      return food.fallbackPricePKR <= 5000;
    });
    if (affordable) assert.ok(lowBudget.items.some((item) => group.groups.includes(item.group)), `low-budget ${conditions.join("+")} missing affordable ${group.name}`);
  }
}

for (const input of [
  { budget: 0, familySize: 1, conditions: ["normal"], priceMap: {} },
  { budget: "not-a-budget", familySize: 1, conditions: ["normal"], priceMap: {} },
]) assert.deepEqual(buildGroceryList(input).items, []);

const deterministicInput = { budget: 20000, familySize: 5, conditions: ["cardio", "bp"], priceMap: {} };
assert.deepEqual(buildGroceryList(deterministicInput), buildGroceryList(deterministicInput));
for (const [terms, condition] of [
  [["sugar", "cheeni", "gur", "honey"], "diabetic"],
  [["salt", "pickle"], "bp"],
  [["ghee", "butter", "vanaspati"], "cholesterol"],
  [["ghee", "butter", "vanaspati"], "cardio"],
]) {
  const list = buildGroceryList({ budget: 20000, familySize: 1, conditions: [condition], priceMap: {} });
  for (const item of list.items) {
    assert.equal(terms.includes(item.name.toLowerCase()), false);
    assert.equal(isFoodAllowed(item.name, [condition]).allowed, true);
  }
}

assert.ok(FOOD_DB.length >= 120);
console.log(`Budget engine checks passed (${FOOD_DB.length} foods).`);

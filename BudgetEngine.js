const { FOOD_DB } = require("./ClinicalData");
const { isFoodAllowed, healthScore, normalizeName } = require("./ClinicalEngine");

const ESSENTIAL_GROUPS = [
  { name: "grains/flour", groups: ["grain", "bakery"] },
  { name: "pulses/legumes", groups: ["legume"] },
  { name: "vegetables", groups: ["vegetable"] },
  { name: "fruits", groups: ["fruit"] },
  { name: "dairy", groups: ["dairy"] },
  { name: "protein", groups: ["egg", "poultry", "meat", "fish", "protein"] },
  { name: "cooking oils", groups: ["oil", "fat"] },
];

function numericPrice(value) {
  const number = typeof value === "number"
    ? value
    : Number(String(value ?? "").replace(/,/g, "").match(/-?\d+(?:\.\d+)?/)?.[0]);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function getWhy(food, conditions, familyScaled = false, family = 1) {
  const traits = [];
  if (food.fiber_g >= 3) traits.push("high fibre");
  if (food.sugar_g <= 5 && !food.addedSugar) traits.push("low sugar");
  if (food.sodium_mg <= 120) traits.push("low sodium");
  if (food.satFat_g <= 1.5) traits.push("low saturated fat");
  const profile = traits.slice(0, 2).join(", ") || "fits the selected profile";
  const labels = conditions.filter((condition) => condition !== "normal");
  const fit = labels.length ? `fits ${labels.join(" + ")}` : "balanced choice";
  return `${profile}; ${fit}${familyScaled ? `; essential for family of ${family}` : ""}`;
}

function buildGroceryListCore({ budget, familySize, conditions = ["normal"], priceMap = {} } = {}) {
  const budgetAmount = Number(budget);
  const family = Number(familySize);
  if (!Number.isFinite(budgetAmount) || budgetAmount <= 0 || !Number.isFinite(family) || family <= 0) {
    return { items: [], removed: [] };
  }
  const selectedConditions = Array.isArray(conditions) ? conditions : ["normal"];
  const normalizedPrices = new Map();
  for (const [key, value] of Object.entries(priceMap || {})) {
    const price = numericPrice(value);
    if (price !== null) normalizedPrices.set(normalizeName(key), price);
  }

  const candidates = [];
  const removed = [];
  for (const food of FOOD_DB) {
    const verdict = isFoodAllowed(food, selectedConditions);
    if (!verdict.allowed) {
      removed.push({ name: food.name, group: food.group, reasons: verdict.reasons });
      continue;
    }
    const livePrice = [food.name, ...(food.aliases || [])]
      .map((key) => normalizedPrices.get(normalizeName(key)))
      .find((value) => Number.isFinite(value) && value > 0);
    const price = livePrice || numericPrice(food.fallbackPricePKR);
    if (!price || price <= 0) {
      removed.push({ name: food.name, group: food.group, reasons: ["no valid price"] });
      continue;
    }
    const score = healthScore(food, selectedConditions);
    candidates.push({
      food,
      price,
      priceSource: livePrice ? "live" : "estimate",
      healthScore: score,
      scorePerRupee: score / price,
      cap: Math.max(1, Math.ceil(Number(food.monthlyUnitsPerPerson || 0) * family * 1.5)),
    });
  }

  const groups = new Map();
  for (const candidate of candidates) {
    const group = candidate.food.varietyGroup || candidate.food.group || "other";
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(candidate);
  }
  const groupNames = [...groups.keys()].sort((a, b) => a.localeCompare(b));
  for (const list of groups.values()) {
    list.sort((a, b) => b.scorePerRupee - a.scorePerRupee || a.food.name.localeCompare(b.food.name));
  }

  let remaining = budgetAmount;
  const selected = [];
  const selectedByName = new Map();
  const pointers = new Map(groupNames.map((group) => [group, 0]));

  // PASS 0: reserve up to half the budget for scaled family essentials.
  const essentialPlans = ESSENTIAL_GROUPS.map((group) => {
    const groupCandidates = candidates
      .filter((candidate) => group.groups.includes(candidate.food.group))
      .sort((a, b) => b.scorePerRupee - a.scorePerRupee || a.food.name.localeCompare(b.food.name))
      .slice(0, 2);
    if (!groupCandidates.length) return null;
    const groupNeed = groupCandidates.reduce(
      (sum, candidate) => sum + Number(candidate.food.monthlyUnitsPerPerson || 0) * family,
      0
    );
    const shares = groupCandidates.length === 1 ? [1] : [0.6, 0.4];
    const picks = groupCandidates.map((candidate, index) => {
      const wanted = Math.max(1, groupNeed * shares[index]);
      const cappedNeed = Math.min(candidate.cap, wanted);
      return { candidate, wanted: cappedNeed, familyScaled: family > 1 && cappedNeed > 1 };
    });
    return { ...group, picks };
  }).filter(Boolean);

  const fullNeedCost = essentialPlans.reduce((sum, group) =>
    sum + group.picks.reduce((groupSum, pick) => groupSum + pick.wanted * pick.candidate.price, 0), 0);
  const essentialsBudget = Math.min(budgetAmount * 0.5, fullNeedCost);
  const scaling = fullNeedCost > essentialsBudget && fullNeedCost > 0
    ? essentialsBudget / fullNeedCost
    : 1;
  const essentialTargets = new Map();
  for (const group of essentialPlans) {
    for (const pick of group.picks) {
      const scaled = scaling < 1
        ? Math.max(1, Math.min(Math.ceil(pick.wanted), Math.floor(pick.wanted * scaling)))
        : Math.max(1, Math.ceil(pick.wanted));
      essentialTargets.set(pick.candidate.food.name, { ...pick, quantity: scaled });
    }
  }

  // Fund one top item per available group first, so expensive groups cannot crowd out all others.
  let essentialsSpent = 0;
  for (const group of essentialPlans) {
    const pick = group.picks[0];
    const candidate = pick.candidate;
    if (candidate.price > essentialsBudget - essentialsSpent || candidate.price > remaining) continue;
    const entry = {
      ...candidate,
      quantity: 1,
      essential: true,
      essentialFamilyScaled: pick.familyScaled,
      cap: Math.max(candidate.cap, 1),
    };
    selected.push(entry);
    selectedByName.set(candidate.food.name, entry);
    remaining -= candidate.price;
    essentialsSpent += candidate.price;
  }

  // Add each group's second choice before scaling quantities, keeping item coverage stable by family size.
  for (const group of essentialPlans) {
    const pick = group.picks[1];
    if (!pick) continue;
    const candidate = pick.candidate;
    if (selectedByName.has(candidate.food.name)) continue;
    if (candidate.price > essentialsBudget - essentialsSpent || candidate.price > remaining) continue;
    const entry = {
      ...candidate,
      quantity: 1,
      essential: true,
      essentialFamilyScaled: pick.familyScaled,
    };
    selected.push(entry);
    selectedByName.set(candidate.food.name, entry);
    remaining -= candidate.price;
    essentialsSpent += candidate.price;
  }

  // Scale all funded essential quantities toward their proportional family-need targets.
  for (const group of essentialPlans) {
    for (const pick of group.picks) {
      const candidate = pick.candidate;
      const entry = selectedByName.get(candidate.food.name);
      if (!entry) continue;
      const targetQuantity = essentialTargets.get(candidate.food.name).quantity;
      const extra = Math.min(targetQuantity, entry.cap) - entry.quantity;
      if (extra <= 0) continue;
      const affordableByReserve = Math.floor((essentialsBudget - essentialsSpent + 1e-9) / candidate.price);
      const affordableByBudget = Math.floor((remaining + 1e-9) / candidate.price);
      const increase = Math.min(extra, affordableByReserve, affordableByBudget);
      if (increase > 0) {
        entry.quantity += increase;
        remaining -= increase * candidate.price;
        essentialsSpent += increase * candidate.price;
      }
    }
  }

  // PASS 1: variety round-robin, adding one unit of each new item that fits.
  while (remaining > 0) {
    let addedInCycle = false;
    for (const group of groupNames) {
      const list = groups.get(group);
      let pointer = pointers.get(group);
      while (pointer < list.length && (selectedByName.has(list[pointer].food.name) || list[pointer].price > remaining)) pointer += 1;
      pointers.set(group, pointer);
      if (pointer >= list.length) continue;
      const candidate = list[pointer];
      pointers.set(group, pointer + 1);
      const entry = { ...candidate, quantity: 1 };
      selected.push(entry);
      selectedByName.set(candidate.food.name, entry);
      remaining -= candidate.price;
      addedInCycle = true;
    }
    if (!addedInCycle) break;
  }

  function passTwo() {
    while (remaining > 0) {
      const eligible = selected
        .filter((entry) => entry.quantity < entry.cap && entry.price <= remaining)
        .sort((a, b) => b.scorePerRupee - a.scorePerRupee || a.food.name.localeCompare(b.food.name));
      if (!eligible.length) break;
      const entry = eligible[0];
      const affordable = Math.floor((remaining + 1e-9) / entry.price);
      const increase = Math.min(entry.cap - entry.quantity, affordable);
      if (increase <= 0) break;
      entry.quantity += increase;
      remaining -= increase * entry.price;
      if (remaining < 1e-8) remaining = 0;
    }
  }

  // PASS 2: raise quantities by score per rupee, up to 1.5x the family monthly need.
  passTwo();
  // PASS 3: if every selected item reached its cap, expand caps once by another 1.5x.
  if (remaining > 0 && selected.length > 0 && selected.every((entry) => entry.quantity >= entry.cap)) {
    selected.forEach((entry) => { entry.cap = Math.ceil(entry.cap * 1.5); });
    passTwo();
  }

  const items = selected
    .map(({ food, price, priceSource, quantity, healthScore: score }) => ({
      name: food.name,
      group: food.group,
      unit: food.unit,
      price,
      priceSource,
      quantity,
      healthScore: score,
      why: getWhy(food, selectedConditions, selectedByName.get(food.name)?.essentialFamilyScaled, family),
    }))
    .sort((a, b) => b.healthScore - a.healthScore || a.name.localeCompare(b.name));

  return { items, removed };
}

function quantityUnits(items) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

function trimToItemLimit(items, itemLimit) {
  const next = items.map((item) => ({ ...item }));
  while (next.length > itemLimit) {
    const essentialCounts = new Map();
    for (const group of ESSENTIAL_GROUPS) {
      essentialCounts.set(group.name, next.filter((item) => group.groups.includes(item.group)).length);
    }
    const removable = next
      .filter((item) => !ESSENTIAL_GROUPS.some((group) =>
        group.groups.includes(item.group) && essentialCounts.get(group.name) <= 1
      ))
      .sort((a, b) => a.healthScore / a.price - b.healthScore / b.price || a.healthScore - b.healthScore || b.name.localeCompare(a.name));
    if (!removable.length) break;
    next.splice(next.indexOf(removable[0]), 1);
  }
  return next;
}

function rebalanceToUnitFloor(result, targetUnits, budget, familySize, itemLimit) {
  let items = trimToItemLimit(result.items, itemLimit).map((item) => ({ ...item }));
  let spent = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const foodByName = new Map(FOOD_DB.map((food) => [food.name, food]));
  const essentialGroupsPresent = new Map();
  for (const group of ESSENTIAL_GROUPS) {
    const members = items.filter((item) => group.groups.includes(item.group));
    if (members.length) essentialGroupsPresent.set(group.name, members.length);
  }

  while (quantityUnits(items) < targetUnits) {
    const targets = items
      .map((item) => {
        const food = foodByName.get(item.name);
        const cap = Math.max(1, Math.ceil(Number(food?.monthlyUnitsPerPerson || 0) * familySize * 1.5));
        return { item, cap, ratio: item.healthScore / item.price };
      })
      .filter(({ item, cap }) => item.quantity < cap)
      .sort((a, b) => b.ratio - a.ratio || a.item.name.localeCompare(b.item.name));
    if (!targets.length) break;

    let changed = false;
    for (const target of targets) {
      const donors = items
        .filter((item) => item.name !== target.item.name && item.price > target.item.price)
        .filter((item) => item.quantity > 1 || !ESSENTIAL_GROUPS.some((group) =>
          group.groups.includes(item.group) && essentialGroupsPresent.get(group.name) <= 1
        ))
        .sort((a, b) => (a.healthScore / a.price) - (b.healthScore / b.price) || b.price - a.price || a.name.localeCompare(b.name));
      for (const donor of donors) {
        const donorCost = donor.price;
        const affordable = Math.floor((budget - spent + donorCost + 1e-9) / target.item.price);
        const increase = Math.min(target.cap - target.item.quantity, affordable);
        if (increase < 2) continue;

        donor.quantity -= 1;
        if (donor.quantity <= 0) {
          items = items.filter((item) => item !== donor);
          for (const group of ESSENTIAL_GROUPS) {
            if (group.groups.includes(donor.group)) essentialGroupsPresent.set(group.name, Math.max(0, (essentialGroupsPresent.get(group.name) || 0) - 1));
          }
        }
        target.item.quantity += increase;
        spent += increase * target.item.price - donorCost;
        changed = true;
        break;
      }
      if (changed) break;
    }
    if (!changed) break;
  }

  // Re-spend any amount freed by trimming/rebalancing using the normal capped PASS 2 priority.
  while (spent < budget - 1e-8) {
    const affordable = items
      .map((item) => {
        const food = foodByName.get(item.name);
        const cap = Math.max(1, Math.ceil(Number(food?.monthlyUnitsPerPerson || 0) * familySize * 1.5));
        return { item, cap, ratio: item.healthScore / item.price };
      })
      .filter(({ item, cap }) => item.quantity < cap && item.price <= budget - spent + 1e-8)
      .sort((a, b) => b.ratio - a.ratio || a.item.name.localeCompare(b.item.name));
    if (!affordable.length) break;
    const { item, cap } = affordable[0];
    const increase = Math.min(cap - item.quantity, Math.floor((budget - spent + 1e-8) / item.price));
    if (increase <= 0) break;
    item.quantity += increase;
    spent += increase * item.price;
  }

  return {
    ...result,
    items: items.sort((a, b) => b.healthScore - a.healthScore || a.name.localeCompare(b.name)),
  };
}

function buildGroceryListAtFamily(input, familySize, memo) {
  if (memo.has(familySize)) return memo.get(familySize);
  const result = buildGroceryListCore({ ...input, familySize });
  if (!Number.isFinite(familySize) || familySize <= 1 || result.items.length === 0) {
    memo.set(familySize, result);
    return result;
  }
  const budget = Number(input.budget);
  const earlierMilestones = [1, 3, 5, 8].filter((family) => family < familySize);
  let targetUnits = quantityUnits(result.items);
  let itemLimit = result.items.length;
  for (const family of earlierMilestones) {
    const baseline = buildGroceryListAtFamily(input, family, memo);
    targetUnits = Math.max(targetUnits, quantityUnits(baseline.items));
    itemLimit = Math.min(itemLimit, baseline.items.length);
  }
  const balanced = rebalanceToUnitFloor(result, targetUnits, budget, familySize, itemLimit);
  memo.set(familySize, balanced);
  return balanced;
}

function buildGroceryList(input = {}) {
  return buildGroceryListAtFamily(input, Number(input.familySize), new Map());
}

module.exports = { buildGroceryList, ESSENTIAL_GROUPS };

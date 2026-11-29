const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { Buffer } = require("node:buffer");
const { FOOD_DB } = require("../ClinicalData");
const { buildGroceryList } = require("../BudgetEngine");

(async () => {
  const { encodeAppIdentifier, normalizeRows, buildPriceMap } = await import("../PriceService.js");
  const { COMMODITY_MAP, UNIT_FACTORS } = await import("../PriceMapping.js");
  const actualSample = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "hapi_sample.json"), "utf8"));
  assert.ok(actualSample.length > 0 && actualSample.length <= 50, "fixture must contain at most 50 representative API rows");
  assert.ok(actualSample.every((row) => !("resource_hdx_id" in row) && !("app_identifier" in row)));

  assert.equal(encodeAppIdentifier("budgetbot", "test@example.com"), Buffer.from("budgetbot:test@example.com").toString("base64"));
  assert.equal(UNIT_FACTORS.kg.dimension, "mass");
  assert.equal(UNIT_FACTORS.l.dimension, "volume");
  assert.equal(UNIT_FACTORS.dozen.factor, 12);

  const now = new Date("2026-11-29T00:00:00Z");
  const fixtureNormalized = normalizeRows(actualSample, { now });
  const fixturePrices = buildPriceMap(fixtureNormalized, FOOD_DB, { COMMODITY_MAP, UNIT_FACTORS });
  assert.ok(fixturePrices.used.length > 0, "recent actual fixture rows should map to FOOD_DB prices");
  assert.ok(fixturePrices.priceMap["Wheat Flour"] > 0);

  const syntheticRow = (commodity_name, overrides = {}) => ({
    commodity_name,
    commodity_category: "test",
    price: 100,
    unit: "KG",
    currency_code: "PKR",
    price_type: "Retail",
    price_flag: "actual",
    market_name: "Lahore",
    admin1_name: "Punjab",
    location_code: "PAK",
    reference_period_start: "2026-10-15T00:00:00",
    reference_period_end: "2026-10-15T00:00:00",
    ...overrides,
  });

  // Synthetic rows below are invented edge cases; the JSON fixture above contains actual HAPI response rows.
  const invalidRows = [
    syntheticRow("old", { reference_period_start: "2026-04-15" }),
    syntheticRow("foreign currency", { currency_code: "USD" }),
    syntheticRow("outside Punjab", { admin1_name: "Sindh" }),
    syntheticRow("zero", { price: 0 }),
    syntheticRow("negative", { price: -1 }),
    syntheticRow("not a number", { price: NaN }),
  ];
  assert.deepEqual(normalizeRows(invalidRows, { now }), []);

  const retailRows = normalizeRows([
    syntheticRow("milk", { price_type: "Wholesale", reference_period_start: "2026-10-15" }),
    syntheticRow("milk", { price_type: "Retail", reference_period_start: "2026-09-15", price: 90 }),
  ], { now });
  assert.equal(retailRows[0].price_type, "Retail", "Retail is preferred over Wholesale");
  assert.equal(retailRows[0].reference_period_start, "2026-09-15");
  const newestRows = normalizeRows([
    syntheticRow("onion", { reference_period_start: "2026-08-15", price: 80 }),
    syntheticRow("onion", { reference_period_start: "2026-10-15", price: 100 }),
  ], { now });
  assert.equal(newestRows[0].price, 100, "newest month wins within the preferred price type");

  const markets = ["Attock", "Rawalpindi", "Islamabad", "Lahore", "Multan"];
  const chooseMarket = (available) => normalizeRows(available.map((market_name) => syntheticRow("market test", { market_name })), { now })[0].market_name;
  assert.equal(chooseMarket(markets), "Attock");
  assert.equal(chooseMarket(markets.slice(1)), "Rawalpindi");
  assert.equal(chooseMarket(markets.slice(2)), "Islamabad");
  assert.equal(chooseMarket(markets.slice(3)), "Lahore");
  assert.equal(chooseMarket(markets.slice(4)), "Multan", "other Punjab markets are used after configured priorities");

  const conversionFoods = [
    { name: "Target 1kg", unit: "1 kg", fallbackPricePKR: 100 },
    { name: "Target 500g", unit: "500 g", fallbackPricePKR: 50 },
    { name: "Target from grams", unit: "1 kg", fallbackPricePKR: 100 },
    { name: "Target 1L", unit: "1 L", fallbackPricePKR: 80 },
    { name: "Incompatible target", unit: "1 kg", fallbackPricePKR: 100 },
  ];
  const conversionRows = [
    syntheticRow("kg to kg", { price: 100, unit: "KG" }),
    syntheticRow("kg to half kg", { price: 100, unit: "kg" }),
    syntheticRow("g to kg", { price: 0.1, unit: "g" }),
    syntheticRow("liters to liter", { price: 80, unit: "L" }),
    syntheticRow("liter to kg", { price: 100, unit: "L" }),
  ];
  const conversion = buildPriceMap(conversionRows, conversionFoods, {
    COMMODITY_MAP: {
      "kg to kg": "Target 1kg",
      "kg to half kg": "Target 500g",
      "g to kg": "Target from grams",
      "liters to liter": "Target 1L",
      "liter to kg": "Incompatible target",
    },
    UNIT_FACTORS,
  });
  assert.equal(conversion.priceMap["Target 1kg"], 100);
  assert.equal(conversion.priceMap["Target 500g"], 50);
  assert.equal(conversion.priceMap["Target from grams"], 100);
  assert.equal(conversion.priceMap["Target 1L"], 80);
  assert.ok(conversion.rejected.some((entry) => entry.commodity === "liter to kg" && entry.reason.includes("incompatible")));

  const sanityFoods = [
    { name: "Too expensive", unit: "1 kg", fallbackPricePKR: 100 },
    { name: "Too cheap", unit: "1 kg", fallbackPricePKR: 100 },
  ];
  const sanity = buildPriceMap([
    syntheticRow("expensive", { price: 1000 }),
    syntheticRow("cheap", { price: 10 }),
  ], sanityFoods, { COMMODITY_MAP: { expensive: "Too expensive", cheap: "Too cheap" }, UNIT_FACTORS });
  assert.deepEqual(sanity.priceMap, {});
  assert.equal(sanity.rejected.length, 2);
  assert.ok(sanity.rejected.every((entry) => entry.reason.includes("sanity check")));

  const unmapped = buildPriceMap([syntheticRow("not mapped")], conversionFoods, { COMMODITY_MAP: {}, UNIT_FACTORS });
  assert.deepEqual(unmapped.priceMap, {});
  assert.equal(unmapped.rejected[0].reason, "commodity is not mapped to a FOOD_DB item");
  const empty = buildPriceMap([], FOOD_DB, { COMMODITY_MAP, UNIT_FACTORS });
  assert.deepEqual(empty, { priceMap: {}, used: [], rejected: [] });

  const fallbackInput = { budget: 20000, familySize: 1, conditions: ["normal"], priceMap: {} };
  assert.deepEqual(buildGroceryList({ ...fallbackInput, priceMap: empty.priceMap }), buildGroceryList(fallbackInput));
  const firstFood = FOOD_DB[0];
  const partial = buildGroceryList({
    ...fallbackInput,
    priceMap: { [firstFood.name]: firstFood.fallbackPricePKR * 1.1 },
  });
  const markedLive = partial.items.find((item) => item.name === firstFood.name);
  assert.ok(markedLive, "priced food should be in the generated list");
  assert.equal(markedLive.priceSource, "live");
  assert.ok(partial.items.some((item) => item.priceSource === "estimate"));
  assert.ok(partial.items.every((item) => ["live", "estimate"].includes(item.priceSource)));

  console.log(`Price service checks passed (${actualSample.length} actual HAPI fixture rows; ${Object.keys(COMMODITY_MAP).length} mapped commodities).`);
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

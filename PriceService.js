import AsyncStorage from "@react-native-async-storage/async-storage";
import * as config from "./PriceConfig.js";
import { COMMODITY_MAP, UNIT_FACTORS } from "./PriceMapping.js";
import clinicalData from "./ClinicalData.js";

const { FOOD_DB } = clinicalData;
const CACHE_KEY = "@budgetbot/hapi-food-prices-v1";
const PAGE_LIMIT = 1000;
const MAX_PAGES = 10;

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthDistance(earlier, later) {
  return (later.getFullYear() - earlier.getFullYear()) * 12 + later.getMonth() - earlier.getMonth();
}

function utf8Bytes(value) {
  const bytes = [];
  for (let i = 0; i < value.length; i += 1) {
    let code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < value.length) {
      const low = value.charCodeAt(i + 1);
      if (low >= 0xdc00 && low <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00);
        i += 1;
      }
    }
    if (code <= 0x7f) bytes.push(code);
    else if (code <= 0x7ff) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    else if (code <= 0xffff) bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    else bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
  }
  return bytes;
}

export function encodeAppIdentifier(name, email) {
  const bytes = utf8Bytes(`${name}:${email}`);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let encoded = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const first = bytes[i];
    const second = bytes[i + 1];
    const third = bytes[i + 2];
    encoded += alphabet[first >> 2];
    encoded += alphabet[((first & 3) << 4) | ((second ?? 0) >> 4)];
    encoded += second === undefined ? "=" : alphabet[((second & 15) << 2) | ((third ?? 0) >> 6)];
    encoded += third === undefined ? "=" : alphabet[third & 63];
  }
  return encoded;
}

function priorityFor(marketName, priority) {
  const index = priority.findIndex((market) => market.toLowerCase() === String(marketName || "").toLowerCase());
  return index < 0 ? priority.length : index;
}

export function normalizeRows(rows, { now = new Date(), config: overrides = {} } = {}) {
  const settings = { ...config, ...overrides };
  const currentDate = now instanceof Date ? now : new Date(now);
  const candidates = (Array.isArray(rows) ? rows : []).filter((row) => {
    const price = Number(row?.price);
    const date = new Date(row?.reference_period_start);
    if (!row || String(row.currency_code || "").toUpperCase() !== "PKR") return false;
    if (!Number.isFinite(price) || price <= 0) return false;
    if (!String(row.admin1_name || "").toLowerCase().includes("punjab")) return false;
    if (!Number.isFinite(date.getTime())) return false;
    const age = monthDistance(date, currentDate);
    return age >= 0 && age <= settings.MAX_PRICE_AGE_MONTHS;
  });

  const byCommodity = new Map();
  candidates.forEach((row) => {
    const key = String(row.commodity_name || "").trim().toLowerCase();
    if (!key) return;
    if (!byCommodity.has(key)) byCommodity.set(key, []);
    byCommodity.get(key).push(row);
  });

  const normalized = [];
  for (const commodityRows of byCommodity.values()) {
    commodityRows.sort((a, b) => {
      const retailDiff = Number(String(a.price_type || "").toLowerCase() !== "retail") - Number(String(b.price_type || "").toLowerCase() !== "retail");
      if (retailDiff) return retailDiff;
      const dateDiff = new Date(b.reference_period_start).getTime() - new Date(a.reference_period_start).getTime();
      if (dateDiff) return dateDiff;
      const marketDiff = priorityFor(a.market_name, settings.MARKET_PRIORITY) - priorityFor(b.market_name, settings.MARKET_PRIORITY);
      if (marketDiff) return marketDiff;
      return String(a.market_name || "").localeCompare(String(b.market_name || ""));
    });
    normalized.push(commodityRows[0]);
  }
  return normalized;
}

function parseUnit(value, factors) {
  const match = String(value || "").trim().toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  const amount = match ? Number(match[1]) : 1;
  let unit = (match ? match[2] : String(value || "").trim()).toLowerCase().replace(/\./g, "").trim();
  if (["kilogram", "kilograms", "kgs"].includes(unit)) unit = "kg";
  if (["gram", "grams"].includes(unit)) unit = "g";
  if (["liter", "liters", "litre", "litres"].includes(unit)) unit = "l";
  if (["milliliter", "milliliters", "millilitre", "millilitres"].includes(unit)) unit = "ml";
  if (["dz", "doz", "dozens"].includes(unit)) unit = "dozen";
  if (["pc", "pcs", "each"].includes(unit)) unit = "piece";
  const factor = factors[unit];
  return factor && Number.isFinite(amount) && amount > 0
    ? { dimension: factor.dimension, baseAmount: amount * factor.factor }
    : null;
}

export function buildPriceMap(normalizedRows, foodDb = FOOD_DB, mapping = { COMMODITY_MAP, UNIT_FACTORS }) {
  const commodityMap = mapping.COMMODITY_MAP || mapping;
  const factors = mapping.UNIT_FACTORS || UNIT_FACTORS;
  const foods = new Map(foodDb.map((food) => [food.name.toLowerCase(), food]));
  const priceMap = {};
  const used = [];
  const rejected = [];

  (Array.isArray(normalizedRows) ? normalizedRows : []).forEach((row) => {
    const commodity = String(row.commodity_name || "").trim();
    const mapped = commodityMap[commodity.toLowerCase()];
    if (!mapped) {
      rejected.push({ commodity, reason: "commodity is not mapped to a FOOD_DB item" });
      return;
    }
    const names = Array.isArray(mapped) ? mapped : [mapped];
    names.forEach((name) => {
      const food = foods.get(String(name).toLowerCase());
      if (!food) {
        rejected.push({ commodity, reason: `mapped FOOD_DB item not found: ${name}` });
        return;
      }
      const source = parseUnit(row.unit, factors);
      const target = parseUnit(food.unit, factors);
      if (!source || !target || source.dimension !== target.dimension) {
        rejected.push({ commodity, reason: `incompatible or unknown units (${row.unit} to ${food.unit})` });
        return;
      }
      const price = Number(row.price) * target.baseAmount / source.baseAmount;
      const fallback = Number(food.fallbackPricePKR);
      const ratio = price / fallback;
      if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(fallback) || fallback <= 0 || ratio < config.SANITY_MIN_RATIO || ratio > config.SANITY_MAX_RATIO) {
        rejected.push({ commodity, reason: `sanity check rejected price ratio ${Number.isFinite(ratio) ? ratio.toFixed(2) : "invalid"}` });
        return;
      }
      priceMap[food.name] = price;
      used.push({ food: food.name, commodity, market: row.market_name || "", month: String(row.reference_period_start || "").slice(0, 7), price });
    });
  });

  return { priceMap, used, rejected };
}

function fallbackResult(message = "Live prices unavailable. Estimated prices used.") {
  return {
    priceMap: {},
    meta: { source: "WFP via HDX HAPI", market: "", asOf: "", liveCount: 0, origin: "fallback", message },
  };
}

async function readCache() {
  try {
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    return cached ? JSON.parse(cached) : null;
  } catch (_) {
    return null;
  }
}

async function requestPage(offset, identifier) {
  const query = new URLSearchParams({
    location_code: config.PRICE_LOCATION_CODE,
    output_format: "json",
    offset: String(offset),
    limit: String(PAGE_LIMIT),
    app_identifier: identifier,
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${config.HAPI_BASE_URL}${config.HAPI_FOOD_PRICE_PATH}?${query.toString()}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`HAPI request failed (${response.status})`);
    const payload = await response.json();
    const rows = Array.isArray(payload) ? payload : payload?.data;
    if (!Array.isArray(rows)) throw new Error("HAPI returned an unexpected response shape");
    return rows;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchRows() {
  const identifier = encodeAppIdentifier(config.HAPI_APP_NAME, config.HAPI_APP_EMAIL);
  const rows = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const current = await requestPage(page * PAGE_LIMIT, identifier);
    rows.push(...current);
    if (current.length < PAGE_LIMIT) break;
  }
  return rows;
}

function resultFromRows(rows, now) {
  const normalized = normalizeRows(rows, { now });
  const built = buildPriceMap(normalized, FOOD_DB, { COMMODITY_MAP, UNIT_FACTORS });
  if (!built.used.length) return fallbackResult("No recent compatible Punjab WFP prices; estimated prices used.");
  const markets = [...new Set(built.used.map((entry) => entry.market).filter(Boolean))];
  const months = built.used.map((entry) => entry.month).filter(Boolean).sort();
  return {
    priceMap: built.priceMap,
    meta: {
      source: "WFP via HDX HAPI",
      market: markets.length === 1 ? markets[0] : "multiple Punjab markets",
      asOf: months[months.length - 1] || "",
      liveCount: built.used.length,
      origin: "live",
      message: "Live Punjab retail prices loaded.",
    },
  };
}

export async function getLivePrices({ forceRefresh = false } = {}) {
  const cached = await readCache();
  const cacheAge = cached && Number.isFinite(cached.savedAt) ? Date.now() - cached.savedAt : Infinity;
  if (!forceRefresh && cached?.result?.priceMap && cacheAge <= config.CACHE_TTL_HOURS * 60 * 60 * 1000) {
    return { ...cached.result, meta: { ...cached.result.meta, origin: "cache", message: "Using cached WFP prices." } };
  }

  try {
    const fresh = resultFromRows(await fetchRows(), new Date());
    if (fresh.meta.origin === "live") {
      try {
        await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), result: fresh }));
      } catch (_) {}
    }
    return fresh;
  } catch (_) {
    if (cached?.result?.priceMap && Object.keys(cached.result.priceMap).length) {
      return { ...cached.result, meta: { ...cached.result.meta, origin: "cache", message: "Live prices unavailable; using saved WFP prices." } };
    }
    return fallbackResult();
  }
}

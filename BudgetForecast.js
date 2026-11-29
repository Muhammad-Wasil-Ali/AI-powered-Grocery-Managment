import * as defaults from "./ForecastConfig.js";

function monthIndex(monthKey) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(monthKey));
  if (!match) return NaN;
  const year = Number(match[1]);
  const month = Number(match[2]);
  return month >= 1 && month <= 12 ? year * 12 + month - 1 : NaN;
}

function monthsBetween(a, b) {
  const aIndex = monthIndex(a);
  const bIndex = monthIndex(b);
  return Number.isFinite(aIndex) && Number.isFinite(bIndex) ? bIndex - aIndex : NaN;
}

function nextMonthKey(monthKey) {
  const index = monthIndex(monthKey);
  if (!Number.isFinite(index)) return "";
  const next = index + 1;
  return `${Math.floor(next / 12)}-${String((next % 12) + 1).padStart(2, "0")}`;
}

function isInflationStale(asOf, today, staleAfterMonths) {
  const gap = monthsBetween(asOf, today);
  return !Number.isFinite(gap) || gap > staleAfterMonths;
}

function forecastNextMonth({ monthlyBudgets, targetMonth, config = {} }) {
  const settings = { ...defaults, ...config };
  const valid = (Array.isArray(monthlyBudgets) ? monthlyBudgets : [])
    .filter((entry) => entry && Number.isFinite(Number(entry.budget)) && Number(entry.budget) > 0 && Number.isFinite(monthIndex(entry.month)))
    .map((entry) => ({ month: entry.month, budget: Number(entry.budget) }))
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-Math.max(0, Math.floor(settings.MAX_MONTHS_USED)));
  if (!valid.length) return null;

  const latestMonth = valid[valid.length - 1].month;
  const rawWeights = valid.map((entry) => settings.RECENCY_DECAY ** monthsBetween(entry.month, latestMonth));
  const weightTotal = rawWeights.reduce((sum, weight) => sum + weight, 0);
  const used = valid.map((entry, index) => ({ ...entry, weight: rawWeights[index] / weightTotal }));
  const weightedAverage = used.reduce((sum, entry) => sum + entry.weight * entry.budget, 0);
  const monthlyInflation = (1 + settings.ANNUAL_INFLATION_PCT / 100) ** (1 / 12) - 1;
  const requestedGap = monthsBetween(latestMonth, targetMonth);
  const gap = Number.isFinite(requestedGap) ? Math.max(1, requestedGap) : 1;
  const inflationFactor = (1 + monthlyInflation) ** gap;
  const rawForecast = weightedAverage * inflationFactor;
  const lastBudget = valid[valid.length - 1].budget;
  const lower = lastBudget * (1 - settings.CAP_DOWN_PCT / 100);
  const upper = lastBudget * (1 + settings.CAP_UP_PCT / 100);
  let capped = rawForecast;
  let capApplied = "none";
  if (rawForecast < lower) { capped = lower; capApplied = "lower"; }
  else if (rawForecast > upper) { capped = upper; capApplied = "upper"; }
  const forecast = Math.round(capped / settings.ROUND_TO) * settings.ROUND_TO;
  const confidence = used.length === 1 ? "low" : used.length <= 3 ? "medium" : "good";

  return {
    forecast,
    rawForecast,
    weightedAverage,
    monthlyInflationPct: monthlyInflation * 100,
    inflationFactor,
    capApplied,
    lastBudget,
    confidence,
    used,
  };
}

export { forecastNextMonth, nextMonthKey, monthsBetween, isInflationStale };

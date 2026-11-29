const assert = require("node:assert/strict");

(async () => {
  const { forecastNextMonth, nextMonthKey, monthsBetween, isInflationStale } = await import("../BudgetForecast.js");
  const configModule = await import("../ForecastConfig.js");
  const config = configModule.default || configModule;
  const base = {
    ANNUAL_INFLATION_PCT: 9.6,
    INFLATION_SOURCE: "test",
    INFLATION_AS_OF: "2026-10",
    INFLATION_STALE_AFTER_MONTHS: 2,
    MAX_MONTHS_USED: 6,
    RECENCY_DECAY: 0.6,
    CAP_DOWN_PCT: 10,
    CAP_UP_PCT: 10,
    ROUND_TO: 10,
  };

  assert.equal(forecastNextMonth({ monthlyBudgets: [{ month: "2026-01", budget: 0 }, { month: "2026-02", budget: -1 }, { month: "2026-03", budget: NaN }], targetMonth: "2026-04" }), null);
  const single = forecastNextMonth({ monthlyBudgets: [{ month: "2026-01", budget: 20000 }], targetMonth: "2026-02", config: base });
  assert.equal(single.weightedAverage, 20000);
  assert.ok(Math.abs(single.monthlyInflationPct - 0.77) < 0.02);
  assert.ok(Math.abs(single.rawForecast - 20153) < 2);
  assert.equal(single.forecast, 20150);
  assert.equal(single.confidence, "low");
  assert.equal(single.capApplied, "none");

  const months = ["2026-01", "2026-02", "2026-03"].map((month, i) => ({ month, budget: [10000, 10000, 20000][i] }));
  const weighted = forecastNextMonth({ monthlyBudgets: months, targetMonth: "2026-04", config: base });
  assert.ok(Math.abs(weighted.used.reduce((sum, entry) => sum + entry.weight, 0) - 1) < 1e-12);
  assert.ok(weighted.used[2].weight > weighted.used[1].weight && weighted.used[1].weight > weighted.used[0].weight);
  const recencyHigh = forecastNextMonth({ monthlyBudgets: months, targetMonth: "2026-04", config: base });
  const recencyLow = forecastNextMonth({ monthlyBudgets: [20000, 10000, 10000].map((budget, i) => ({ month: ["2026-01", "2026-02", "2026-03"][i], budget })), targetMonth: "2026-04", config: base });
  assert.ok(recencyHigh.forecast > recencyLow.forecast, "newer high budgets should forecast higher");

  const jump = forecastNextMonth({ monthlyBudgets: [10000, 10000, 30000].map((budget, i) => ({ month: ["2026-01", "2026-02", "2026-03"][i], budget })), targetMonth: "2026-04", config: base });
  assert.equal(jump.capApplied, "lower");
  assert.ok(jump.forecast >= 27000 && jump.forecast <= 33000, "final forecast must honor last-month cap");
  const noUpRoom = forecastNextMonth({ monthlyBudgets: [{ month: "2026-03", budget: 20000 }], targetMonth: "2026-04", config: { ...base, CAP_UP_PCT: 0 } });
  assert.equal(noUpRoom.forecast, noUpRoom.lastBudget);
  assert.equal(noUpRoom.capApplied, "upper");

  const noInflation = forecastNextMonth({ monthlyBudgets: months, targetMonth: "2026-04", config: { ...base, ANNUAL_INFLATION_PCT: 0, CAP_DOWN_PCT: 100, CAP_UP_PCT: 100 } });
  assert.equal(noInflation.rawForecast, noInflation.weightedAverage);
  const oneGap = forecastNextMonth({ monthlyBudgets: [{ month: "2026-09", budget: 20000 }], targetMonth: "2026-10", config: base });
  const threeGap = forecastNextMonth({ monthlyBudgets: [{ month: "2026-09", budget: 20000 }], targetMonth: "2026-12", config: base });
  assert.ok(threeGap.inflationFactor > oneGap.inflationFactor);

  const cappedMonths = forecastNextMonth({ monthlyBudgets: Array.from({ length: 8 }, (_, i) => ({ month: `2026-${String(i + 1).padStart(2, "0")}`, budget: 10000 + i * 100 })), targetMonth: "2026-09", config: base });
  assert.equal(cappedMonths.used.length, 6);
  assert.equal(cappedMonths.used[0].month, "2026-03");
  const rounded = forecastNextMonth({ monthlyBudgets: [{ month: "2026-01", budget: 20003 }], targetMonth: "2026-02", config: base });
  assert.equal(rounded.forecast % base.ROUND_TO, 0);
  assert.equal(isInflationStale("2026-10", "2026-11", 2), false);
  assert.equal(isInflationStale("2026-10", "2027-01", 2), true);
  assert.equal(monthsBetween("2026-06", "2026-09"), 3);
  assert.equal(nextMonthKey("2026-12"), "2027-01");
  assert.deepEqual(
    forecastNextMonth({ monthlyBudgets: months, targetMonth: "2026-04", config: base }),
    forecastNextMonth({ monthlyBudgets: months, targetMonth: "2026-04", config: base }),
    "same input must be deterministic"
  );
  assert.equal(config.ANNUAL_INFLATION_PCT, 9.6);
  console.log("Budget forecast checks passed.");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

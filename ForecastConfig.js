// Weights and caps are DRAFT defaults and must be approved by the team/committee. Update ANNUAL_INFLATION_PCT, INFLATION_SOURCE and INFLATION_AS_OF by hand whenever PBS publishes a new monthly CPI figure.
export const ANNUAL_INFLATION_PCT = 9.6;
export const INFLATION_SOURCE = "Pakistan Bureau of Statistics, National CPI, year-on-year, October 2026";
export const INFLATION_AS_OF = "2026-10"; // YYYY-MM
export const INFLATION_STALE_AFTER_MONTHS = 2;
export const MAX_MONTHS_USED = 6;
export const RECENCY_DECAY = 0.6;
export const CAP_DOWN_PCT = 10;
export const CAP_UP_PCT = 10;
export const ROUND_TO = 10;

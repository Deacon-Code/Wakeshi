/**
 * inference/forecast.js
 *
 * Lightweight forecasting pipeline for the five MVP prediction targets.
 * Strategy: weighted linear trend (recent years weighted higher) with
 * a small standard-error band for probability estimation.
 *
 * Can be run standalone to print forecasts:
 *   node inference/forecast.js
 *
 * Or imported as a module:
 *   const { forecastAll, probabilityAbove } = require('./inference/forecast');
 */

require("dotenv").config();
const ss = require("simple-statistics");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const CDSRecord = require("../models/CDSRecord");
const Market = require("../models/Market");

// ─── Config ───────────────────────────────────────────────────────────────────

const TARGET_FALL_YEAR = new Date().getFullYear() + 1; // predict next cycle

// Market definitions: metric → human question template and threshold
const MARKET_TEMPLATES = [
  {
    metric: "applicants_total",
    question: (y, t) => `Will WFU total applicants in fall ${y} exceed ${t.toLocaleString()}?`,
    threshold_fn: (forecast) => Math.round(forecast / 500) * 500, // round to nearest 500
    direction: "above",
  },
  {
    metric: "acceptance_rate",
    question: (y, t) =>
      `Will WFU acceptance rate in fall ${y} fall below ${(t * 100).toFixed(1)}%?`,
    threshold_fn: (forecast) => Math.round(forecast * 200) / 200, // round to nearest 0.5%
    direction: "below",
  },
  {
    metric: "enrolled_total",
    question: (y, t) =>
      `Will WFU enrolled first-year class size in fall ${y} exceed ${t.toLocaleString()}?`,
    threshold_fn: (forecast) => Math.round(forecast / 50) * 50,
    direction: "above",
  },
  {
    metric: "yield_rate",
    question: (y, t) =>
      `Will WFU yield rate in fall ${y} rise above ${(t * 100).toFixed(1)}%?`,
    threshold_fn: (forecast) => Math.round(forecast * 200) / 200,
    direction: "above",
  },
  {
    metric: "average_high_school_gpa",
    question: (y, t) =>
      `Will WFU average enrolled HS GPA in fall ${y} reach at least ${t.toFixed(2)}?`,
    threshold_fn: (forecast) => Math.round(forecast * 100) / 100,
    direction: "above",
  },
];

// ─── Math helpers ─────────────────────────────────────────────────────────────

/**
 * Weighted linear regression.
 * More recent years receive higher weight (exponential decay backward).
 */
function weightedLinearForecast(years, values, targetYear, decayRate = 0.85) {
  if (years.length < 2) return values[values.length - 1];

  const pairs = years.map((y, i) => ({ x: y, y: values[i] }));
  const maxYear = Math.max(...years);
  const weights = years.map((y) => Math.pow(decayRate, maxYear - y));

  // Weighted means
  const wSum = weights.reduce((a, b) => a + b, 0);
  const xBar = pairs.reduce((s, p, i) => s + weights[i] * p.x, 0) / wSum;
  const yBar = pairs.reduce((s, p, i) => s + weights[i] * p.y, 0) / wSum;

  // Weighted slope and intercept
  const num = pairs.reduce((s, p, i) => s + weights[i] * (p.x - xBar) * (p.y - yBar), 0);
  const den = pairs.reduce((s, p, i) => s + weights[i] * Math.pow(p.x - xBar, 2), 0);

  const slope = den === 0 ? 0 : num / den;
  const intercept = yBar - slope * xBar;

  return slope * targetYear + intercept;
}

/**
 * Residual standard error from a linear fit (for uncertainty band).
 */
function residualStdError(years, values) {
  if (years.length < 3) return null;
  const regression = ss.linearRegression(years.map((y, i) => [y, values[i]]));
  const fn = ss.linearRegressionLine(regression);
  const residuals = values.map((v, i) => v - fn(years[i]));
  return ss.standardDeviation(residuals);
}

/**
 * Normal CDF approximation (Abramowitz & Stegun).
 */
function normalCDF(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-0.5 * x * x);
  const p =
    d *
    t *
    (0.3193815 + t * (-0.3565638 + t * (1.7814779 + t * (-1.8212560 + t * 1.3302744))));
  return x >= 0 ? 1 - p : p;
}

/**
 * Probability that forecast > threshold, given forecast mean and std error.
 */
function probabilityAbove(forecastMean, stdError, threshold) {
  if (!stdError || stdError === 0) return forecastMean > threshold ? 0.85 : 0.15;
  const z = (forecastMean - threshold) / stdError;
  return normalCDF(z);
}

function probabilityBelow(forecastMean, stdError, threshold) {
  return 1 - probabilityAbove(forecastMean, stdError, threshold);
}

// ─── Main forecast pipeline ───────────────────────────────────────────────────

async function forecastAll(targetYear = TARGET_FALL_YEAR) {
  const records = await CDSRecord.find({ is_estimated: false })
    .sort({ fall_year: 1 })
    .lean();

  if (records.length < 3) {
    throw new Error("Need at least 3 historical records to forecast. Run seed first.");
  }

  const results = {};

  for (const template of MARKET_TEMPLATES) {
    const { metric } = template;
    const pairs = records
      .filter((r) => r[metric] != null)
      .map((r) => ({ year: r.fall_year, value: r[metric] }));

    if (pairs.length < 2) {
      console.warn(`  ⚠ Not enough data for ${metric}, skipping`);
      continue;
    }

    const years = pairs.map((p) => p.year);
    const values = pairs.map((p) => p.value);

    const forecastMean = weightedLinearForecast(years, values, targetYear);
    const stdError = residualStdError(years, values);
    const threshold = template.threshold_fn(forecastMean);

    const prob =
      template.direction === "above"
        ? probabilityAbove(forecastMean, stdError, threshold)
        : probabilityBelow(forecastMean, stdError, threshold);

    results[metric] = {
      metric,
      target_fall_year: targetYear,
      forecast_mean: forecastMean,
      std_error: stdError,
      threshold,
      direction: template.direction,
      model_probability: Math.min(0.97, Math.max(0.03, prob)), // clamp to [0.03, 0.97]
      question: template.question(targetYear, threshold),
    };
  }

  return results;
}

/**
 * Create or update Market documents from forecast results.
 */
async function createMarkets(forecasts) {
  for (const f of Object.values(forecasts)) {
    await Market.findOneAndUpdate(
      { target_fall_year: f.target_fall_year, metric: f.metric },
      {
        target_fall_year: f.target_fall_year,
        metric: f.metric,
        question: f.question,
        threshold: f.threshold,
        direction: f.direction,
        model_probability: f.model_probability,
        market_probability: f.model_probability, // initialize to model estimate
        status: "open",
      },
      { upsert: true, new: true }
    );
    console.log(
      `  ✓ Market: ${f.question}\n    model_prob=${(f.model_probability * 100).toFixed(1)}%`
    );
  }
}

// ─── CLI entry point ──────────────────────────────────────────────────────────

if (require.main === module) {
  (async () => {
    await connectDB();
    console.log(`\nForecasting for fall ${TARGET_FALL_YEAR}...\n`);
    const forecasts = await forecastAll(TARGET_FALL_YEAR);
    await createMarkets(forecasts);
    console.log("\n✓ Markets created/updated");
    await mongoose.disconnect();
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { forecastAll, probabilityAbove, probabilityBelow };

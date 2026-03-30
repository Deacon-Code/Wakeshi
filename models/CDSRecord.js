const mongoose = require("mongoose");

/**
 * CDSRecord stores one academic-year snapshot of Wake Forest CDS data.
 * Raw counts come from CDS sections C1 and C12.
 * Derived fields (acceptance_rate, yield_rate) are computed at ingestion
 * and stored so the API never recalculates them.
 */
const CDSRecordSchema = new mongoose.Schema(
  {
    // e.g. "2024-2025"
    academic_year: {
      type: String,
      required: true,
      unique: true,
      match: /^\d{4}-\d{4}$/,
    },

    // Fall year integer (the "entry" year), e.g. 2024 for AY 2024-2025
    fall_year: { type: Number, required: true, unique: true },

    // ── Admissions (CDS C1) ──────────────────────────────────────────────
    applicants_total: { type: Number, default: null },
    applicants_men: { type: Number, default: null },
    applicants_women: { type: Number, default: null },

    admitted_total: { type: Number, default: null },
    admitted_men: { type: Number, default: null },
    admitted_women: { type: Number, default: null },

    enrolled_total: { type: Number, default: null },
    enrolled_full_time: { type: Number, default: null },
    enrolled_part_time: { type: Number, default: null },

    // ── Derived metrics (stored post-ingestion) ──────────────────────────
    // acceptance_rate = admitted_total / applicants_total
    acceptance_rate: { type: Number, default: null },
    // yield_rate = enrolled_total / admitted_total
    yield_rate: { type: Number, default: null },

    // ── First-year academic profile (CDS C12) ────────────────────────────
    average_high_school_gpa: { type: Number, default: null },
    pct_submitting_gpa: { type: Number, default: null },

    // ── SAT/ACT profile (CDS C9) — stored for phase-2 markets ───────────
    sat_composite_25: { type: Number, default: null },
    sat_composite_50: { type: Number, default: null },
    sat_composite_75: { type: Number, default: null },

    sat_ebrw_25: { type: Number, default: null },
    sat_ebrw_50: { type: Number, default: null },
    sat_ebrw_75: { type: Number, default: null },

    sat_math_25: { type: Number, default: null },
    sat_math_50: { type: Number, default: null },
    sat_math_75: { type: Number, default: null },

    act_composite_25: { type: Number, default: null },
    act_composite_50: { type: Number, default: null },
    act_composite_75: { type: Number, default: null },

    pct_submitting_sat: { type: Number, default: null },
    pct_submitting_act: { type: Number, default: null },

    // ── Retention / graduation (CDS B22 / B4-B11) ───────────────────────
    first_year_retention_rate: { type: Number, default: null },
    six_year_graduation_rate: { type: Number, default: null },

    // ── Metadata ─────────────────────────────────────────────────────────
    source_url: { type: String, default: null },
    ingested_at: { type: Date, default: Date.now },
    is_estimated: { type: Boolean, default: false }, // true = model forecast
  },
  { timestamps: true }
);

// Virtual: formatted acceptance rate as a percentage string
CDSRecordSchema.virtual("acceptance_rate_pct").get(function () {
  if (this.acceptance_rate == null) return null;
  return (this.acceptance_rate * 100).toFixed(2) + "%";
});

// Pre-save hook: auto-compute derived fields if raw counts exist
CDSRecordSchema.pre("save", function (next) {
  if (this.applicants_total && this.admitted_total) {
    this.acceptance_rate = this.admitted_total / this.applicants_total;
  }
  if (this.admitted_total && this.enrolled_total) {
    this.yield_rate = this.enrolled_total / this.admitted_total;
  }
  next();
});

module.exports = mongoose.model("CDSRecord", CDSRecordSchema);

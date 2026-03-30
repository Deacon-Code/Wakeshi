const mongoose = require("mongoose");

/**
 * A Market represents a single yes/no prediction question
 * for a specific CDS metric in a specific upcoming fall year.
 *
 * Example: "Will WFU total applicants exceed 19,500 in fall 2025?"
 */
const MarketSchema = new mongoose.Schema(
  {
    // Which fall year this market is predicting
    target_fall_year: { type: Number, required: true },

    // One of the five MVP targets
    metric: {
      type: String,
      required: true,
      enum: [
        "applicants_total",
        "acceptance_rate",
        "enrolled_total",
        "yield_rate",
        "average_high_school_gpa",
      ],
    },

    // Human-readable question shown to traders
    question: { type: String, required: true },

    // The threshold value the question is about
    threshold: { type: Number, required: true },

    // "above" | "below" — direction of the question relative to threshold
    direction: { type: String, enum: ["above", "below"], required: true },

    // Model's probability estimate at market open (0–1)
    model_probability: { type: Number, default: 0.5, min: 0, max: 1 },

    // Running market-implied probability derived from trade volume
    market_probability: { type: Number, default: 0.5, min: 0, max: 1 },

    // Total virtual currency wagered YES / NO
    volume_yes: { type: Number, default: 0 },
    volume_no: { type: Number, default: 0 },

    status: {
      type: String,
      enum: ["open", "closed", "resolved"],
      default: "open",
    },

    // Filled when the actual CDS data arrives and market is resolved
    outcome: { type: Boolean, default: null }, // true = YES won
    actual_value: { type: Number, default: null },
    resolved_at: { type: Date, default: null },

    opens_at: { type: Date, default: Date.now },
    closes_at: { type: Date, default: null },
  },
  { timestamps: true }
);

// Compound unique index: one market per metric per year
MarketSchema.index({ target_fall_year: 1, metric: 1 }, { unique: true });

// Recompute market_probability from volume whenever trades change it
MarketSchema.methods.updateProbability = function () {
  const total = this.volume_yes + this.volume_no;
  if (total === 0) {
    this.market_probability = this.model_probability;
  } else {
    // Simple linear blend: 80% trade-volume signal, 20% model anchor
    const trade_signal = this.volume_yes / total;
    this.market_probability = 0.8 * trade_signal + 0.2 * this.model_probability;
  }
};

module.exports = mongoose.model("Market", MarketSchema);

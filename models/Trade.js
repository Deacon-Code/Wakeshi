const mongoose = require("mongoose");

const TradeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    market: { type: mongoose.Schema.Types.ObjectId, ref: "Market", required: true },

    // true = betting YES, false = betting NO
    position: { type: Boolean, required: true },

    amount: { type: Number, required: true, min: 1 },

    // Probability at the time of trade (for payout calculations)
    probability_at_trade: { type: Number, required: true },

    // Filled at market resolution
    payout: { type: Number, default: null },
    is_winner: { type: Boolean, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Trade", TradeSchema);

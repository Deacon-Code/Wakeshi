const router = require("express").Router();
const Trade = require("../models/Trade");
const Market = require("../models/Market");
const User = require("../models/User");
const auth = require("../middleware/auth");

// POST /api/trades — place a trade
router.post("/", auth, async (req, res) => {
  const { market_id, position, amount } = req.body;

  if (typeof position !== "boolean") {
    return res.status(400).json({ error: "position must be true (YES) or false (NO)" });
  }
  if (!amount || amount < 1) {
    return res.status(400).json({ error: "amount must be at least 1" });
  }

  try {
    const market = await Market.findById(market_id);
    if (!market) return res.status(404).json({ error: "Market not found" });
    if (market.status !== "open") {
      return res.status(400).json({ error: "Market is not open for trading" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    if (user.balance < amount) {
      return res.status(400).json({ error: "Insufficient balance" });
    }

    // Deduct balance
    user.balance -= amount;
    user.total_trades += 1;
    await user.save();

    // Record trade
    const trade = await Trade.create({
      user: user._id,
      market: market._id,
      position,
      amount,
      probability_at_trade: market.market_probability,
    });

    // Update market volume and recompute probability
    if (position) {
      market.volume_yes += amount;
    } else {
      market.volume_no += amount;
    }
    market.updateProbability();
    await market.save();

    res.status(201).json({
      trade,
      new_balance: user.balance,
      market_probability: market.market_probability,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/trades/my — current user's trade history
router.get("/my", auth, async (req, res) => {
  try {
    const trades = await Trade.find({ user: req.user.id })
      .populate("market", "question metric target_fall_year status")
      .sort({ createdAt: -1 })
      .lean();
    res.json(trades);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/trades/resolve/:marketId — admin: resolve market with actual value
router.post("/resolve/:marketId", auth, async (req, res) => {
  const { actual_value } = req.body;
  if (actual_value == null) {
    return res.status(400).json({ error: "actual_value is required" });
  }

  try {
    const market = await Market.findById(req.params.marketId);
    if (!market) return res.status(404).json({ error: "Market not found" });
    if (market.status === "resolved") {
      return res.status(400).json({ error: "Market already resolved" });
    }

    // Determine outcome
    const outcome =
      market.direction === "above"
        ? actual_value > market.threshold
        : actual_value < market.threshold;

    market.status = "resolved";
    market.outcome = outcome;
    market.actual_value = actual_value;
    market.resolved_at = new Date();
    await market.save();

    // Pay out winners
    const winningTrades = await Trade.find({ market: market._id, position: outcome });
    const totalVolume = market.volume_yes + market.volume_no;

    for (const trade of winningTrades) {
      // Payout: proportional share of total pool
      const payout = totalVolume > 0 ? Math.floor((trade.amount / (outcome ? market.volume_yes : market.volume_no)) * totalVolume) : trade.amount;
      trade.payout = payout;
      trade.is_winner = true;
      await trade.save();

      await User.findByIdAndUpdate(trade.user, {
        $inc: { balance: payout, total_wins: 1 },
      });
    }

    // Mark losing trades
    await Trade.updateMany(
      { market: market._id, position: !outcome },
      { payout: 0, is_winner: false }
    );

    res.json({ outcome, actual_value, winners: winningTrades.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

const router = require("express").Router();
const Market = require("../models/Market");
const Trade = require("../models/Trade");
const auth = require("../middleware/auth");

// GET /api/markets — all open markets with summary stats
router.get("/", async (req, res) => {
  try {
    const markets = await Market.find({ status: "open" })
      .sort({ target_fall_year: 1, metric: 1 })
      .lean();

    const enriched = await Promise.all(
      markets.map(async (m) => {
        const tradeCount = await Trade.countDocuments({ market: m._id });
        return { ...m, trade_count: tradeCount };
      })
    );

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/markets/:id
router.get("/:id", async (req, res) => {
  try {
    const market = await Market.findById(req.params.id).lean();
    if (!market) return res.status(404).json({ error: "Market not found" });

    const trades = await Trade.find({ market: market._id })
      .populate("user", "username")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.json({ ...market, recent_trades: trades });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/markets/metric/:metric — market for a specific metric
router.get("/metric/:metric", async (req, res) => {
  try {
    const market = await Market.findOne({
      metric: req.params.metric,
      status: "open",
    })
      .sort({ target_fall_year: -1 })
      .lean();

    if (!market) return res.status(404).json({ error: "No open market for that metric" });
    res.json(market);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

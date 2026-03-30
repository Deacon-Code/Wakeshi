const router = require("express").Router();
const CDSRecord = require("../models/CDSRecord");

// GET /api/cds — all records, sorted oldest→newest
router.get("/", async (req, res) => {
  try {
    const records = await CDSRecord.find({ is_estimated: false })
      .sort({ fall_year: 1 })
      .lean();
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/cds/latest — most recent verified record
router.get("/latest", async (req, res) => {
  try {
    const record = await CDSRecord.findOne({ is_estimated: false })
      .sort({ fall_year: -1 })
      .lean();
    if (!record) return res.status(404).json({ error: "No CDS records found" });
    res.json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/cds/trend/:metric — time series for a single metric
router.get("/trend/:metric", async (req, res) => {
  const VALID_METRICS = [
    "applicants_total", "admitted_total", "enrolled_total",
    "acceptance_rate", "yield_rate", "average_high_school_gpa",
    "sat_composite_25", "sat_composite_50", "sat_composite_75",
    "act_composite_25", "act_composite_50", "act_composite_75",
    "first_year_retention_rate",
  ];

  const { metric } = req.params;
  if (!VALID_METRICS.includes(metric)) {
    return res.status(400).json({ error: `Invalid metric. Valid: ${VALID_METRICS.join(", ")}` });
  }

  try {
    const records = await CDSRecord.find({ is_estimated: false, [metric]: { $ne: null } })
      .sort({ fall_year: 1 })
      .select(`fall_year academic_year ${metric} -_id`)
      .lean();

    res.json({
      metric,
      series: records.map((r) => ({ year: r.fall_year, value: r[metric] })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/cds/:year — single year record
router.get("/:year", async (req, res) => {
  try {
    const record = await CDSRecord.findOne({ fall_year: parseInt(req.params.year) }).lean();
    if (!record) return res.status(404).json({ error: "Year not found" });
    res.json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

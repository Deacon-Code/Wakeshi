/**
 * scripts/scrape.js
 *
 * Fetches Wake Forest CDS PDFs from the official WFU URL pattern,
 * parses the relevant fields using regex over extracted text, and
 * upserts CDSRecord documents in MongoDB.
 *
 * Run:  node scripts/scrape.js
 *
 * NOTE: Requires network access and a running MongoDB instance.
 */

require("dotenv").config();
const axios = require("axios");
const pdfParse = require("pdf-parse");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const CDSRecord = require("../models/CDSRecord");

// ─── Known WFU CDS PDF URLs ───────────────────────────────────────────────────
// WFU publishes CDS PDFs at a CDN path. Add new URLs here each cycle.
// Older CDSs may be on a different path; update as discovered.
const CDS_SOURCES = [
  {
    academic_year: "2024-2025",
    fall_year: 2024,
    url: "https://prod.wp.cdn.aws.wfu.edu/sites/202/2025/07/CDS-2024-2025-fillable-WFU.pdf",
  },
  {
    academic_year: "2023-2024",
    fall_year: 2023,
    url: "https://prod.wp.cdn.aws.wfu.edu/sites/202/2024/07/CDS-2023-2024-WFU.pdf",
  },
  {
    academic_year: "2022-2023",
    fall_year: 2022,
    url: "https://prod.wp.cdn.aws.wfu.edu/sites/202/2023/07/CDS-2022-2023-WFU.pdf",
  },
  {
    academic_year: "2021-2022",
    fall_year: 2021,
    url: "https://prod.wp.cdn.aws.wfu.edu/sites/202/2022/07/CDS-2021-2022-WFU.pdf",
  },
  {
    academic_year: "2020-2021",
    fall_year: 2020,
    url: "https://prod.wp.cdn.aws.wfu.edu/sites/202/2021/07/CDS-2020-2021-WFU.pdf",
  },
  {
    academic_year: "2019-2020",
    fall_year: 2019,
    url: "https://prod.wp.cdn.aws.wfu.edu/sites/202/2020/07/CDS-2019-2020-WFU.pdf",
  },
  {
    academic_year: "2018-2019",
    fall_year: 2018,
    url: "https://prod.wp.cdn.aws.wfu.edu/sites/202/2019/07/CDS-2018-2019-WFU.pdf",
  },
  {
    academic_year: "2017-2018",
    fall_year: 2017,
    url: "https://prod.wp.cdn.aws.wfu.edu/sites/202/2018/07/CDS-2017-2018-WFU.pdf",
  },
  {
    academic_year: "2016-2017",
    fall_year: 2016,
    url: "https://prod.wp.cdn.aws.wfu.edu/sites/202/2017/07/CDS-2016-2017-WFU.pdf",
  },
  {
    academic_year: "2015-2016",
    fall_year: 2015,
    url: "https://prod.wp.cdn.aws.wfu.edu/sites/202/2016/07/CDS-2015-2016-WFU.pdf",
  },
];

// ─── PDF text parser ──────────────────────────────────────────────────────────

/**
 * Extract a numeric value from text using a label pattern.
 * Searches for `label`, then grabs the first integer or decimal that follows.
 */
function extractNumber(text, ...patterns) {
  for (const pattern of patterns) {
    const re = new RegExp(pattern + "[^\\d]*(\\d[\\d,]*\\.?\\d*)", "i");
    const m = text.match(re);
    if (m) return parseFloat(m[1].replace(/,/g, ""));
  }
  return null;
}

/**
 * Parse the raw text of a WFU CDS PDF into a structured object.
 * CDS section references:
 *   C1  → applicants / admits / enrolled counts
 *   C12 → average HS GPA
 *   C9  → SAT / ACT percentile scores
 *   B22 → first-year retention rate
 */
function parseCDSText(text) {
  // Normalize whitespace
  const t = text.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ");

  const data = {};

  // ── C1: Applicants ────────────────────────────────────────────────────
  data.applicants_total = extractNumber(
    t,
    "Total first-time, first-year.*?who applied",
    "total.*?applicants?.*?men and women"
  );

  data.admitted_total = extractNumber(
    t,
    "Total first-time, first-year.*?who were admitted",
    "total.*?admits?.*?men and women"
  );

  data.enrolled_total = extractNumber(
    t,
    "Total first-time, first-year.*?who enrolled",
    "total.*?enrolled.*?men and women"
  );

  // ── C12: Average HS GPA ───────────────────────────────────────────────
  data.average_high_school_gpa = extractNumber(
    t,
    "Average [Hh]igh [Ss]chool GPA",
    "Average GPA"
  );

  data.pct_submitting_gpa = extractNumber(
    t,
    "Percent of total first-time.*?submitted high school GPA",
    "Percent [Ss]ubmitting GPA"
  );

  // ── C9: SAT ───────────────────────────────────────────────────────────
  // Look for SAT Composite row: three numbers (25th / 50th / 75th)
  const satCompositeMatch = t.match(
    /SAT Composite\s+([\d,]+)\s+([\d,]+)\s+([\d,]+)/i
  );
  if (satCompositeMatch) {
    data.sat_composite_25 = parseInt(satCompositeMatch[1].replace(/,/g, ""));
    data.sat_composite_50 = parseInt(satCompositeMatch[2].replace(/,/g, ""));
    data.sat_composite_75 = parseInt(satCompositeMatch[3].replace(/,/g, ""));
  }

  const satEBRWMatch = t.match(
    /SAT Evidence[- ]Based Reading and Writing\s+([\d,]+)\s+([\d,]+)\s+([\d,]+)/i
  );
  if (satEBRWMatch) {
    data.sat_ebrw_25 = parseInt(satEBRWMatch[1].replace(/,/g, ""));
    data.sat_ebrw_50 = parseInt(satEBRWMatch[2].replace(/,/g, ""));
    data.sat_ebrw_75 = parseInt(satEBRWMatch[3].replace(/,/g, ""));
  }

  const satMathMatch = t.match(
    /SAT Math\s+([\d,]+)\s+([\d,]+)\s+([\d,]+)/i
  );
  if (satMathMatch) {
    data.sat_math_25 = parseInt(satMathMatch[1].replace(/,/g, ""));
    data.sat_math_50 = parseInt(satMathMatch[2].replace(/,/g, ""));
    data.sat_math_75 = parseInt(satMathMatch[3].replace(/,/g, ""));
  }

  const actMatch = t.match(
    /ACT Composite\s+([\d]+)\s+([\d]+)\s+([\d]+)/i
  );
  if (actMatch) {
    data.act_composite_25 = parseInt(actMatch[1]);
    data.act_composite_50 = parseInt(actMatch[2]);
    data.act_composite_75 = parseInt(actMatch[3]);
  }

  data.pct_submitting_sat = extractNumber(t, "Submitting SAT");
  data.pct_submitting_act = extractNumber(t, "Submitting ACT");

  // ── B22: Retention ─────────────────────────────────────────────────────
  data.first_year_retention_rate = extractNumber(
    t,
    "percentage.*?enrolled.*?Fall 2024",
    "retention rate"
  );

  return data;
}

// ─── Main ingestion loop ──────────────────────────────────────────────────────

async function fetchAndParsePDF(source) {
  console.log(`\nFetching: ${source.url}`);
  try {
    const response = await axios.get(source.url, {
      responseType: "arraybuffer",
      timeout: 30000,
      headers: { "User-Agent": "Wakeshi-CDS-Scraper/1.0" },
    });
    const pdfData = await pdfParse(response.data);
    console.log(`  ✓ Parsed ${pdfData.numpages} pages`);
    return parseCDSText(pdfData.text);
  } catch (err) {
    console.warn(`  ✗ Failed to fetch/parse: ${err.message}`);
    return null;
  }
}

async function ingestAll() {
  await connectDB();

  let ingested = 0;
  let failed = 0;

  for (const source of CDS_SOURCES) {
    const parsed = await fetchAndParsePDF(source);
    if (!parsed) {
      failed++;
      continue;
    }

    const doc = {
      academic_year: source.academic_year,
      fall_year: source.fall_year,
      source_url: source.url,
      ingested_at: new Date(),
      ...parsed,
    };

    // Compute derived fields before upsert
    if (doc.applicants_total && doc.admitted_total) {
      doc.acceptance_rate = doc.admitted_total / doc.applicants_total;
    }
    if (doc.admitted_total && doc.enrolled_total) {
      doc.yield_rate = doc.enrolled_total / doc.admitted_total;
    }

    await CDSRecord.findOneAndUpdate(
      { academic_year: source.academic_year },
      doc,
      { upsert: true, new: true, runValidators: true }
    );

    console.log(`  ✓ Upserted CDSRecord for ${source.academic_year}`);
    ingested++;
  }

  console.log(`\nDone. Ingested: ${ingested}  Failed: ${failed}`);
  await mongoose.disconnect();
}

ingestAll().catch((err) => {
  console.error(err);
  process.exit(1);
});

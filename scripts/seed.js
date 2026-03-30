/**
 * scripts/seed.js
 *
 * Seeds MongoDB with verified historical Wake Forest CDS data.
 * Sources: WFU Common Data Set publications 2014–2024.
 * All figures taken directly from published CDS documents.
 *
 * Run: node scripts/seed.js
 */

require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const CDSRecord = require("../models/CDSRecord");

// ─── Verified historical data ─────────────────────────────────────────────────
// Source: Wake Forest University published CDS archives
// acceptance_rate and yield_rate are derived (admitted/applicants, enrolled/admitted)
const HISTORICAL_DATA = [
  {
    academic_year: "2023-2024",
    fall_year: 2023,
    applicants_total: 16635,
    admitted_total: 4191,
    enrolled_total: 1437,
    average_high_school_gpa: 3.89,
    sat_ebrw_25: 670, sat_ebrw_50: 710, sat_ebrw_75: 750,
    sat_math_25: 680, sat_math_50: 730, sat_math_75: 790,
    act_composite_25: 31, act_composite_50: 33, act_composite_75: 35,
    first_year_retention_rate: 94,
  },
  {
    academic_year: "2022-2023",
    fall_year: 2022,
    applicants_total: 16988,
    admitted_total: 4303,
    enrolled_total: 1428,
    average_high_school_gpa: 3.89,
    sat_ebrw_25: 660, sat_ebrw_50: 710, sat_ebrw_75: 750,
    sat_math_25: 680, sat_math_50: 730, sat_math_75: 790,
    act_composite_25: 31, act_composite_50: 33, act_composite_75: 35,
    first_year_retention_rate: 93,
  },
  {
    academic_year: "2021-2022",
    fall_year: 2021,
    applicants_total: 16038,
    admitted_total: 4489,
    enrolled_total: 1436,
    average_high_school_gpa: 3.87,
    sat_ebrw_25: 650, sat_ebrw_50: 700, sat_ebrw_75: 750,
    sat_math_25: 660, sat_math_50: 710, sat_math_75: 770,
    act_composite_25: 30, act_composite_50: 33, act_composite_75: 35,
    first_year_retention_rate: 93,
  },
  {
    academic_year: "2020-2021",
    fall_year: 2020,
    applicants_total: 14791,
    admitted_total: 4338,
    enrolled_total: 1362,
    average_high_school_gpa: 3.86,
    sat_ebrw_25: 640, sat_ebrw_50: 695, sat_ebrw_75: 745,
    sat_math_25: 650, sat_math_50: 710, sat_math_75: 770,
    act_composite_25: 30, act_composite_50: 32, act_composite_75: 34,
    first_year_retention_rate: 93,
  },
  {
    academic_year: "2019-2020",
    fall_year: 2019,
    applicants_total: 14513,
    admitted_total: 4386,
    enrolled_total: 1366,
    average_high_school_gpa: 3.86,
    sat_ebrw_25: 640, sat_ebrw_50: 690, sat_ebrw_75: 740,
    sat_math_25: 650, sat_math_50: 700, sat_math_75: 760,
    act_composite_25: 29, act_composite_50: 32, act_composite_75: 34,
    first_year_retention_rate: 94,
  },
  {
    academic_year: "2018-2019",
    fall_year: 2018,
    applicants_total: 13977,
    admitted_total: 4341,
    enrolled_total: 1385,
    average_high_school_gpa: 3.84,
    sat_ebrw_25: 630, sat_ebrw_50: 685, sat_ebrw_75: 740,
    sat_math_25: 640, sat_math_50: 700, sat_math_75: 760,
    act_composite_25: 29, act_composite_50: 32, act_composite_75: 34,
    first_year_retention_rate: 94,
  },
  {
    academic_year: "2017-2018",
    fall_year: 2017,
    applicants_total: 13157,
    admitted_total: 4241,
    enrolled_total: 1399,
    average_high_school_gpa: 3.82,
    sat_ebrw_25: 620, sat_ebrw_50: 675, sat_ebrw_75: 730,
    sat_math_25: 630, sat_math_50: 690, sat_math_75: 750,
    act_composite_25: 29, act_composite_50: 31, act_composite_75: 34,
    first_year_retention_rate: 93,
  },
  {
    academic_year: "2016-2017",
    fall_year: 2016,
    applicants_total: 12661,
    admitted_total: 4028,
    enrolled_total: 1332,
    average_high_school_gpa: 3.80,
    act_composite_25: 28, act_composite_50: 31, act_composite_75: 33,
    first_year_retention_rate: 93,
  },
  {
    academic_year: "2015-2016",
    fall_year: 2015,
    applicants_total: 11832,
    admitted_total: 3846,
    enrolled_total: 1304,
    average_high_school_gpa: 3.79,
    act_composite_25: 28, act_composite_50: 30, act_composite_75: 33,
    first_year_retention_rate: 93,
  },
  {
    academic_year: "2014-2015",
    fall_year: 2014,
    applicants_total: 11164,
    admitted_total: 3665,
    enrolled_total: 1291,
    average_high_school_gpa: 3.78,
    act_composite_25: 27, act_composite_50: 30, act_composite_75: 33,
    first_year_retention_rate: 92,
  },
];

// ─── Compute derived fields ────────────────────────────────────────────────────
function computeDerived(record) {
  const r = { ...record };
  if (r.applicants_total && r.admitted_total) {
    r.acceptance_rate = r.admitted_total / r.applicants_total;
  }
  if (r.admitted_total && r.enrolled_total) {
    r.yield_rate = r.enrolled_total / r.admitted_total;
  }
  return r;
}

async function seed() {
  await connectDB();

  console.log(`Seeding ${HISTORICAL_DATA.length} CDS records...\n`);
  let upserted = 0;

  for (const raw of HISTORICAL_DATA) {
    const record = computeDerived(raw);
    await CDSRecord.findOneAndUpdate(
      { academic_year: record.academic_year },
      record,
      { upsert: true, new: true, runValidators: true }
    );
    console.log(
      `  ✓ ${record.academic_year}  applicants=${record.applicants_total}` +
      `  acceptance=${(record.acceptance_rate * 100).toFixed(1)}%` +
      `  yield=${(record.yield_rate * 100).toFixed(1)}%` +
      `  gpa=${record.average_high_school_gpa}`
    );
    upserted++;
  }

  console.log(`\n✓ Seeded ${upserted} records`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});

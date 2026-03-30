import { useEffect, useState } from "react";
import api from "../utils/api";
import { fmtNum, fmtPct, fmtGPA, metricLabel } from "../utils/format";
import TrendChart from "../components/TrendChart";
import "./History.css";

const METRICS = [
  "applicants_total",
  "acceptance_rate",
  "enrolled_total",
  "yield_rate",
  "average_high_school_gpa",
];

export default function History() {
  const [records, setRecords] = useState([]);
  const [selectedMetric, setSelectedMetric] = useState("applicants_total");
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/cds")
      .then((r) => setRecords([...r.data].reverse()))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api.get(`/cds/trend/${selectedMetric}`)
      .then((r) => setTrend(r.data.series))
      .catch(() => {});
  }, [selectedMetric]);

  function fmt(key, val) {
    if (val == null) return <span className="dim">—</span>;
    if (key === "acceptance_rate" || key === "yield_rate") return fmtPct(val);
    if (key === "average_high_school_gpa") return fmtGPA(val);
    return fmtNum(val);
  }

  return (
    <div className="page">
      <h1 className="hist-title">CDS Historical Data</h1>
      <p className="dim" style={{ fontSize: "0.875rem", marginBottom: "2rem" }}>
        Wake Forest University Common Data Set — 2014 to 2023
      </p>

      {/* ── Trend explorer ── */}
      <div className="card hist-chart-card">
        <div className="hist-chart-header">
          <span className="label">Trend Explorer</span>
          <div className="hist-metric-tabs">
            {METRICS.map((m) => (
              <button
                key={m}
                className={`hist-metric-tab ${selectedMetric === m ? "active" : ""}`}
                onClick={() => setSelectedMetric(m)}
              >
                {metricLabel(m)}
              </button>
            ))}
          </div>
        </div>
        {trend.length > 0 && (
          <TrendChart data={trend} metric={selectedMetric} />
        )}
      </div>

      {/* ── Data table ── */}
      <div className="hist-table-wrap">
        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "3rem" }}>
            <div className="spinner" style={{ width: 24, height: 24 }} />
          </div>
        ) : (
          <table className="hist-table">
            <thead>
              <tr>
                <th>Year</th>
                <th>Applicants</th>
                <th>Admitted</th>
                <th>Enrolled</th>
                <th>Accept Rate</th>
                <th>Yield Rate</th>
                <th>Avg GPA</th>
                <th>ACT 25/50/75</th>
                <th>Retention</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r._id}>
                  <td className="mono gold">{r.fall_year}</td>
                  <td className="mono">{fmt("applicants_total", r.applicants_total)}</td>
                  <td className="mono">{fmt("admitted_total", r.admitted_total)}</td>
                  <td className="mono">{fmt("enrolled_total", r.enrolled_total)}</td>
                  <td className="mono">{fmt("acceptance_rate", r.acceptance_rate)}</td>
                  <td className="mono">{fmt("yield_rate", r.yield_rate)}</td>
                  <td className="mono">{fmt("average_high_school_gpa", r.average_high_school_gpa)}</td>
                  <td className="mono">
                    {r.act_composite_25 ? `${r.act_composite_25} / ${r.act_composite_50} / ${r.act_composite_75}` : <span className="dim">—</span>}
                  </td>
                  <td className="mono">
                    {r.first_year_retention_rate ? r.first_year_retention_rate + "%" : <span className="dim">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

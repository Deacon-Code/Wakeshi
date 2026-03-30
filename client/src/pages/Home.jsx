import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import { fmtNum, fmtPct, fmtGPA } from "../utils/format";
import "./Home.css";

export default function Home() {
  const [latest, setLatest] = useState(null);
  const [markets, setMarkets] = useState([]);

  useEffect(() => {
    api.get("/cds/latest").then((r) => setLatest(r.data)).catch(() => {});
    api.get("/markets").then((r) => setMarkets(r.data.slice(0, 3))).catch(() => {});
  }, []);

  return (
    <div className="home">
      {/* ── Hero ── */}
      <section className="hero">
        <div className="hero-ticker">
          {latest && (
            <>
              <span>FALL {latest.fall_year}</span>
              <span className="ticker-sep">·</span>
              <span>{fmtNum(latest.applicants_total)} APPLICANTS</span>
              <span className="ticker-sep">·</span>
              <span>{fmtPct(latest.acceptance_rate)} ACCEPTANCE</span>
              <span className="ticker-sep">·</span>
              <span>{fmtPct(latest.yield_rate)} YIELD</span>
              <span className="ticker-sep">·</span>
              <span>{fmtGPA(latest.average_high_school_gpa)} AVG GPA</span>
            </>
          )}
        </div>

        <div className="hero-body">
          <div className="hero-eyebrow label">Wake Forest University · Prediction Markets</div>
          <h1 className="hero-title">
            <span className="hero-w">W</span>AKESHI
          </h1>
          <p className="hero-sub">
            Trade virtual currency on Wake Forest's incoming class statistics.<br />
            Forecasts built on a decade of CDS data.
          </p>
          <div className="hero-ctas">
            <Link to="/markets" className="btn btn-gold" style={{ fontSize: "0.9rem", padding: "0.75rem 2rem" }}>
              View Markets →
            </Link>
            <Link to="/register" className="btn btn-outline" style={{ fontSize: "0.9rem", padding: "0.75rem 2rem" }}>
              Start Trading
            </Link>
          </div>
        </div>
      </section>

      {/* ── Latest CDS snapshot ── */}
      {latest && (
        <section className="page home-stats">
          <div className="section-header">
            <span className="label">Latest Verified Data</span>
            <span className="mono dim">CDS {latest.academic_year}</span>
          </div>
          <div className="home-stat-grid">
            {[
              { label: "Total Applicants", value: fmtNum(latest.applicants_total) },
              { label: "Acceptance Rate", value: fmtPct(latest.acceptance_rate) },
              { label: "Enrolled Class", value: fmtNum(latest.enrolled_total) },
              { label: "Yield Rate", value: fmtPct(latest.yield_rate) },
              { label: "Avg HS GPA", value: fmtGPA(latest.average_high_school_gpa) },
              { label: "Retention Rate", value: latest.first_year_retention_rate ? latest.first_year_retention_rate + "%" : "—" },
            ].map((s) => (
              <div key={s.label} className="card home-stat-card">
                <span className="label">{s.label}</span>
                <span className="stat-value">{s.value}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Open markets preview ── */}
      {markets.length > 0 && (
        <section className="page home-markets">
          <div className="section-header">
            <span className="label">Open Markets</span>
            <Link to="/markets" className="mono dim" style={{ fontSize: "0.75rem" }}>
              View all →
            </Link>
          </div>
          <div className="home-market-list">
            {markets.map((m) => {
              const prob = m.market_probability ?? 0.5;
              const probColor = prob > 0.65 ? "var(--green)" : prob < 0.35 ? "var(--red)" : "var(--gold)";
              return (
                <Link key={m._id} to={`/markets/${m._id}`} className="home-market-row card card-tight">
                  <span className="home-market-q">{m.question}</span>
                  <div className="home-market-right">
                    <span className="mono" style={{ color: probColor, fontSize: "0.9rem" }}>
                      {fmtPct(prob)}
                    </span>
                    <span className="label">YES</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Footer ── */}
      <footer className="home-footer">
        <span className="mono dim" style={{ fontSize: "0.7rem" }}>
          Data sourced from Wake Forest University Common Data Set publications.
          Virtual currency only — no real money.
        </span>
      </footer>
    </div>
  );
}

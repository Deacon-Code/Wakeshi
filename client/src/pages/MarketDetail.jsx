import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { metricLabel, metricFormat, fmtPct } from "../utils/format";
import TrendChart from "../components/TrendChart";
import TradeModal from "../components/TradeModal";
import "./MarketDetail.css";

export default function MarketDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [market, setMarket] = useState(null);
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  async function load() {
    try {
      const { data } = await api.get(`/markets/${id}`);
      setMarket(data);
      const t = await api.get(`/cds/trend/${data.metric}`);
      setTrend(t.data.series);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [id]);

  if (loading) return (
    <div style={{ display: "flex", justifyContent: "center", padding: "5rem" }}>
      <div className="spinner" style={{ width: 28, height: 28 }} />
    </div>
  );

  if (!market) return (
    <div className="page"><p className="dim">Market not found.</p></div>
  );

  const prob = market.market_probability ?? 0.5;
  const probColor = prob > 0.65 ? "var(--green)" : prob < 0.35 ? "var(--red)" : "var(--gold)";
  const total = (market.volume_yes || 0) + (market.volume_no || 0);

  return (
    <div className="page">
      <Link to="/markets" className="back-link dim mono">← Markets</Link>

      <div className="md-layout">
        {/* ── Left: main info ── */}
        <div className="md-main">
          <div className="md-meta">
            <span className="label">{metricLabel(market.metric)} · FALL {market.target_fall_year}</span>
            <span className={`badge badge-${market.status}`}>{market.status}</span>
          </div>

          <h1 className="md-question">{market.question}</h1>

          {/* Probability display */}
          <div className="md-prob-block">
            <div className="md-prob-big" style={{ color: probColor }}>
              {fmtPct(prob)}
            </div>
            <div className="label">probability YES</div>
            <div className="md-prob-bar-outer">
              <div
                className="md-prob-bar-inner"
                style={{ width: `${prob * 100}%`, background: probColor }}
              />
            </div>
            <div className="md-prob-ends">
              <span className="mono" style={{ color: "var(--green)", fontSize: "0.75rem" }}>
                YES {fmtPct(prob)}
              </span>
              <span className="mono" style={{ color: "var(--red)", fontSize: "0.75rem" }}>
                NO {fmtPct(1 - prob)}
              </span>
            </div>
          </div>

          {/* Stats row */}
          <div className="md-stats-row">
            <div className="md-stat">
              <span className="label">Model Probability</span>
              <span className="mono">{fmtPct(market.model_probability)}</span>
            </div>
            <div className="md-stat">
              <span className="label">Volume YES</span>
              <span className="mono green">¥{(market.volume_yes || 0).toLocaleString()}</span>
            </div>
            <div className="md-stat">
              <span className="label">Volume NO</span>
              <span className="mono red">¥{(market.volume_no || 0).toLocaleString()}</span>
            </div>
            <div className="md-stat">
              <span className="label">Total Volume</span>
              <span className="mono">¥{total.toLocaleString()}</span>
            </div>
            <div className="md-stat">
              <span className="label">Threshold</span>
              <span className="mono gold">{metricFormat(market.metric, market.threshold)}</span>
            </div>
            <div className="md-stat">
              <span className="label">Direction</span>
              <span className="mono">{market.direction === "above" ? "▲ Above" : "▼ Below"}</span>
            </div>
          </div>

          {/* Trade button */}
          {market.status === "open" && (
            user ? (
              <button
                className="btn btn-gold md-trade-btn"
                onClick={() => setShowModal(true)}
              >
                Place Trade
              </button>
            ) : (
              <div className="md-login-cta">
                <Link to="/login" className="btn btn-gold">Sign in to trade</Link>
                <span className="dim" style={{ fontSize: "0.8rem" }}>or <Link to="/register">create an account</Link></span>
              </div>
            )
          )}

          {/* Historical trend chart */}
          {trend.length > 0 && (
            <div className="md-chart-section">
              <div className="section-header" style={{ marginBottom: "0.75rem" }}>
                <span className="label">Historical Trend — {metricLabel(market.metric)}</span>
              </div>
              <TrendChart
                data={trend}
                metric={market.metric}
                forecastYear={market.target_fall_year}
                forecastValue={market.threshold}
              />
            </div>
          )}
        </div>

        {/* ── Right: recent trades ── */}
        <div className="md-sidebar">
          <div className="label" style={{ marginBottom: "0.75rem" }}>Recent Trades</div>
          {market.recent_trades?.length > 0 ? (
            <div className="md-trades-list">
              {market.recent_trades.map((t) => (
                <div key={t._id} className="md-trade-row">
                  <span className="mono" style={{ fontSize: "0.75rem", color: "var(--text-2)" }}>
                    {t.user?.username || "anon"}
                  </span>
                  <span
                    className="mono"
                    style={{
                      fontSize: "0.75rem",
                      color: t.position ? "var(--green)" : "var(--red)",
                    }}
                  >
                    {t.position ? "YES" : "NO"}
                  </span>
                  <span className="mono dim" style={{ fontSize: "0.75rem" }}>
                    ¥{t.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="dim" style={{ fontSize: "0.8rem" }}>No trades yet. Be the first.</p>
          )}
        </div>
      </div>

      {showModal && (
        <TradeModal
          market={market}
          onClose={() => setShowModal(false)}
          onTraded={load}
        />
      )}
    </div>
  );
}

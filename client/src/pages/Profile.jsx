import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { fmtCurrency, fmtPct } from "../utils/format";
import "./Profile.css";

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    refreshUser();
    api.get("/trades/my")
      .then((r) => setTrades(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const winRate = user?.total_trades
    ? ((user.total_wins / user.total_trades) * 100).toFixed(1) + "%"
    : "—";

  return (
    <div className="page">
      <h1 className="profile-title">Profile</h1>

      {/* ── Stats ── */}
      <div className="profile-stats-grid">
        {[
          { label: "Balance", value: fmtCurrency(user?.balance), highlight: true },
          { label: "Total Trades", value: user?.total_trades ?? 0 },
          { label: "Wins", value: user?.total_wins ?? 0 },
          { label: "Win Rate", value: winRate },
        ].map((s) => (
          <div key={s.label} className="card profile-stat">
            <span className="label">{s.label}</span>
            <span className={`stat-value ${s.highlight ? "gold" : ""}`}>{s.value}</span>
          </div>
        ))}
      </div>

      {/* ── Trade history ── */}
      <div className="profile-section-header">
        <span className="label">Trade History</span>
        <span className="mono dim" style={{ fontSize: "0.7rem" }}>{trades.length} trades</span>
      </div>

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: "3rem" }}>
          <div className="spinner" style={{ width: 24, height: 24 }} />
        </div>
      ) : trades.length === 0 ? (
        <div className="profile-empty">
          <p className="dim" style={{ fontSize: "0.875rem" }}>No trades yet.</p>
          <Link to="/markets" className="btn btn-gold" style={{ marginTop: "1rem" }}>
            Browse Markets
          </Link>
        </div>
      ) : (
        <div className="profile-trades-wrap">
          <table className="profile-trades-table">
            <thead>
              <tr>
                <th>Market</th>
                <th>Position</th>
                <th>Amount</th>
                <th>Odds at Trade</th>
                <th>Payout</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {trades.map((t) => (
                <tr key={t._id}>
                  <td>
                    {t.market ? (
                      <Link
                        to={`/markets/${t.market._id}`}
                        style={{ fontSize: "0.8rem", color: "var(--text-2)" }}
                      >
                        {t.market.question?.slice(0, 60)}…
                      </Link>
                    ) : (
                      <span className="dim">—</span>
                    )}
                  </td>
                  <td>
                    <span
                      className="mono"
                      style={{
                        color: t.position ? "var(--green)" : "var(--red)",
                        fontSize: "0.8rem",
                      }}
                    >
                      {t.position ? "YES" : "NO"}
                    </span>
                  </td>
                  <td className="mono" style={{ fontSize: "0.8rem" }}>
                    ¥{t.amount.toLocaleString()}
                  </td>
                  <td className="mono dim" style={{ fontSize: "0.8rem" }}>
                    {fmtPct(t.probability_at_trade)}
                  </td>
                  <td className="mono" style={{ fontSize: "0.8rem" }}>
                    {t.payout != null ? `¥${t.payout.toLocaleString()}` : <span className="dim">Pending</span>}
                  </td>
                  <td>
                    {t.is_winner === true && (
                      <span className="badge" style={{ background: "rgba(62,207,142,0.12)", color: "var(--green)" }}>WIN</span>
                    )}
                    {t.is_winner === false && (
                      <span className="badge" style={{ background: "rgba(240,71,71,0.1)", color: "var(--red)" }}>LOSS</span>
                    )}
                    {t.is_winner === null && (
                      <span className="badge badge-closed">OPEN</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

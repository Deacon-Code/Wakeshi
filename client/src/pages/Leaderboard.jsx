import { useEffect, useState } from "react";
import api from "../utils/api";
import { fmtCurrency } from "../utils/format";
import "./Leaderboard.css";

export default function Leaderboard() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/users/leaderboard")
      .then((r) => setUsers(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const medals = ["🥇", "🥈", "🥉"];

  return (
    <div className="page">
      <h1 className="lb-title">Leaderboard</h1>
      <p className="dim" style={{ fontSize: "0.875rem", marginBottom: "2rem" }}>
        Top traders ranked by virtual currency balance.
      </p>

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}>
          <div className="spinner" style={{ width: 24, height: 24 }} />
        </div>
      ) : users.length === 0 ? (
        <div className="lb-empty">
          <span className="mono dim">No traders yet. Be the first to sign up.</span>
        </div>
      ) : (
        <div className="lb-table-wrap">
          <table className="lb-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Trader</th>
                <th>Balance</th>
                <th>Trades</th>
                <th>Wins</th>
                <th>Win Rate</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, i) => {
                const winRate = u.total_trades
                  ? ((u.total_wins / u.total_trades) * 100).toFixed(0) + "%"
                  : "—";
                return (
                  <tr key={u.username} className={i < 3 ? "lb-top" : ""}>
                    <td className="lb-rank mono">
                      {medals[i] || <span className="dim">{i + 1}</span>}
                    </td>
                    <td className="lb-name mono">{u.username}</td>
                    <td className="mono gold">{fmtCurrency(u.balance)}</td>
                    <td className="mono dim">{u.total_trades}</td>
                    <td className="mono">{u.total_wins}</td>
                    <td className="mono">{winRate}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

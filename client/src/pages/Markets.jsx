import { useEffect, useState } from "react";
import api from "../utils/api";
import MarketCard from "../components/MarketCard";
import "./Markets.css";

export default function Markets() {
  const [markets, setMarkets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/markets")
      .then((r) => setMarkets(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page">
      <div className="markets-header">
        <div>
          <h1 className="markets-title">Prediction Markets</h1>
          <p className="markets-sub dim">
            Trade on Wake Forest's next incoming class statistics.
          </p>
        </div>
        <div className="markets-meta mono dim" style={{ fontSize: "0.75rem", textAlign: "right" }}>
          <div>{markets.length} open market{markets.length !== 1 ? "s" : ""}</div>
          <div style={{ color: "var(--text-3)" }}>Virtual currency only</div>
        </div>
      </div>

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}>
          <div className="spinner" style={{ width: 28, height: 28 }} />
        </div>
      ) : markets.length === 0 ? (
        <div className="markets-empty">
          <span className="mono dim">No open markets. Run <code>npm run forecast</code> on the backend.</span>
        </div>
      ) : (
        <div className="markets-grid">
          {markets.map((m) => (
            <MarketCard key={m._id} market={m} />
          ))}
        </div>
      )}
    </div>
  );
}

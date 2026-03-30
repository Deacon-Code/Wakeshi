import { useNavigate } from "react-router-dom";
import { metricLabel, fmtPct } from "../utils/format";
import "./MarketCard.css";

const METRIC_ICONS = {
  applicants_total: "◈",
  acceptance_rate: "◉",
  enrolled_total: "◎",
  yield_rate: "◑",
  average_high_school_gpa: "◐",
};

export default function MarketCard({ market }) {
  const navigate = useNavigate();
  const prob = market.market_probability ?? 0.5;
  const modelProb = market.model_probability ?? 0.5;
  const total = (market.volume_yes || 0) + (market.volume_no || 0);

  const probColor =
    prob > 0.65 ? "var(--green)" : prob < 0.35 ? "var(--red)" : "var(--gold)";

  return (
    <div
      className="market-card"
      onClick={() => navigate(`/markets/${market._id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && navigate(`/markets/${market._id}`)}
    >
      <div className="mc-header">
        <span className="mc-icon">{METRIC_ICONS[market.metric] || "◆"}</span>
        <div>
          <div className="label">{metricLabel(market.metric)}</div>
          <div className="mc-year mono dim">FALL {market.target_fall_year}</div>
        </div>
        <span className={`badge badge-${market.status}`}>{market.status}</span>
      </div>

      <p className="mc-question">{market.question}</p>

      <div className="mc-prob-bar-wrap">
        <div className="mc-prob-bar">
          <div
            className="mc-prob-fill"
            style={{ width: `${prob * 100}%`, background: probColor }}
          />
        </div>
        <div className="mc-prob-labels">
          <span className="label">YES</span>
          <span className="label">NO</span>
        </div>
      </div>

      <div className="mc-stats">
        <div className="mc-stat">
          <span className="label">Market</span>
          <span className="mono" style={{ color: probColor }}>
            {fmtPct(prob)}
          </span>
        </div>
        <div className="mc-stat">
          <span className="label">Model</span>
          <span className="mono dim">{fmtPct(modelProb)}</span>
        </div>
        <div className="mc-stat">
          <span className="label">Volume</span>
          <span className="mono">¥{total.toLocaleString()}</span>
        </div>
        {market.trade_count != null && (
          <div className="mc-stat">
            <span className="label">Trades</span>
            <span className="mono">{market.trade_count}</span>
          </div>
        )}
      </div>
    </div>
  );
}

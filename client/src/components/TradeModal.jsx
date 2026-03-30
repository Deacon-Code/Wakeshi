import { useState } from "react";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { fmtCurrency } from "../utils/format";
import "./TradeModal.css";

export default function TradeModal({ market, onClose, onTraded }) {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [position, setPosition] = useState(null); // true=YES, false=NO
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);

  const prob = market.market_probability ?? 0.5;
  const maxBet = user?.balance ?? 0;

  const potentialPayout =
    position != null && amount
      ? Math.floor(
          (parseFloat(amount) /
            (position ? market.volume_yes + parseFloat(amount) : market.volume_no + parseFloat(amount))) *
            ((market.volume_yes || 0) + (market.volume_no || 0) + parseFloat(amount))
        )
      : null;

  async function handleSubmit() {
    if (position === null) return toast("Select YES or NO", "error");
    const amt = parseFloat(amount);
    if (!amt || amt < 1) return toast("Enter an amount ≥ 1", "error");
    if (amt > maxBet) return toast("Insufficient balance", "error");

    setLoading(true);
    try {
      await api.post("/trades", { market_id: market._id, position, amount: amt });
      await refreshUser();
      toast(`Trade placed — ¥${amt} on ${position ? "YES" : "NO"}`, "success");
      onTraded?.();
      onClose();
    } catch (err) {
      toast(err.response?.data?.error || "Trade failed", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Place Trade</h3>
          <button className="btn btn-ghost" onClick={onClose}>✕</button>
        </div>

        <p className="modal-question">{market.question}</p>

        <div className="modal-prob-row">
          <span className="label">Current odds</span>
          <span className="mono gold">{(prob * 100).toFixed(1)}% YES</span>
        </div>

        <div className="modal-position-row">
          <button
            className={`btn btn-yes modal-pos-btn ${position === true ? "selected" : ""}`}
            onClick={() => setPosition(true)}
          >
            ▲ YES
          </button>
          <button
            className={`btn btn-no modal-pos-btn ${position === false ? "selected" : ""}`}
            onClick={() => setPosition(false)}
          >
            ▼ NO
          </button>
        </div>

        <div className="modal-amount-row">
          <label className="label" htmlFor="amount">Amount</label>
          <div className="modal-amount-input-wrap">
            <span className="modal-currency">¥</span>
            <input
              id="amount"
              type="number"
              min="1"
              max={maxBet}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              style={{ paddingLeft: "1.5rem" }}
            />
          </div>
          <div className="modal-quick-btns">
            {[25, 50, 100, 250].map((v) => (
              <button
                key={v}
                className="btn btn-outline"
                style={{ fontSize: "0.7rem", padding: "0.3rem 0.6rem" }}
                onClick={() => setAmount(Math.min(v, maxBet).toString())}
              >
                ¥{v}
              </button>
            ))}
            <button
              className="btn btn-outline"
              style={{ fontSize: "0.7rem", padding: "0.3rem 0.6rem" }}
              onClick={() => setAmount(maxBet.toString())}
            >
              MAX
            </button>
          </div>
        </div>

        <div className="modal-footer-stats">
          <div>
            <span className="label">Your balance</span>
            <span className="mono">{fmtCurrency(maxBet)}</span>
          </div>
          {potentialPayout != null && (
            <div>
              <span className="label">Est. payout (if win)</span>
              <span className="mono green">¥{potentialPayout.toLocaleString()}</span>
            </div>
          )}
        </div>

        <button
          className="btn btn-gold"
          style={{ width: "100%", marginTop: "1rem", fontSize: "0.85rem", padding: "0.75rem" }}
          onClick={handleSubmit}
          disabled={loading || position === null || !amount}
        >
          {loading ? <span className="spinner" style={{ width: 16, height: 16 }} /> : "Confirm Trade"}
        </button>
      </div>
    </div>
  );
}

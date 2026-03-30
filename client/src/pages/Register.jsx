import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import "./Auth.css";

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form.username, form.email, form.password);
      toast("Account created — ¥1,000 starting balance loaded", "success");
      navigate("/markets");
    } catch (err) {
      toast(err.response?.data?.error || "Registration failed", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-brand">
        <span className="auth-w">W</span>AKESHI
      </div>
      <p className="auth-tagline">Wake Forest Prediction Markets</p>

      <form className="auth-form" onSubmit={handleSubmit}>
        <h2 className="auth-heading">Create Account</h2>
        <p className="auth-bonus">Receive ¥1,000 in virtual currency to start trading.</p>

        <div className="field">
          <label className="label">Username</label>
          <input
            type="text"
            placeholder="deacon_trader"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            required minLength={3}
          />
        </div>

        <div className="field">
          <label className="label">Email</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
        </div>

        <div className="field">
          <label className="label">Password</label>
          <input
            type="password"
            placeholder="••••••••"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required minLength={6}
          />
        </div>

        <button className="btn btn-gold" style={{ width: "100%", padding: "0.75rem" }} disabled={loading}>
          {loading ? <span className="spinner" style={{ width: 16, height: 16 }} /> : "Create Account"}
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}

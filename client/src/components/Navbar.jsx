import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { fmtCurrency } from "../utils/format";
import "./Navbar.css";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="navbar-brand">
          <span className="navbar-brand-w">W</span>AKESHI
        </NavLink>

        <div className="navbar-links">
          <NavLink to="/markets" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
            Markets
          </NavLink>
          <NavLink to="/history" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
            CDS Data
          </NavLink>
          <NavLink to="/leaderboard" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
            Leaderboard
          </NavLink>
        </div>

        <div className="navbar-right">
          {user ? (
            <>
              <NavLink to="/profile" className="navbar-balance">
                <span className="label">Balance</span>
                <span className="mono gold">{fmtCurrency(user.balance)}</span>
              </NavLink>
              <button className="btn btn-ghost" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="btn btn-ghost">Login</NavLink>
              <NavLink to="/register" className="btn btn-gold">Sign Up</NavLink>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

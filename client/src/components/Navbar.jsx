import { Activity, BookOpen, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { fetchHealth } from '../api/incidents.js';

export function Navbar() {
  const [health, setHealth] = useState({ state: 'checking', label: 'Checking API' });

  useEffect(() => {
    let active = true;

    async function check() {
      try {
        const res = await fetchHealth();
        if (active) {
          setHealth({
            state: res.status === 'ok' ? 'ok' : 'degraded',
            label: res.database === 'connected' ? 'API & MongoDB OK' : 'DB Degraded',
          });
        }
      } catch {
        if (active) {
          setHealth({ state: 'degraded', label: 'API Offline' });
        }
      }
    }

    check();
    const timer = setInterval(check, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          <span className="brand-icon">
            <Activity size={18} />
          </span>
          <span>OpsPulse</span>
        </NavLink>

        <nav className="nav-links" aria-label="Primary Navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <ShieldAlert size={16} />
            Incidents
          </NavLink>
          <NavLink
            to="/runbooks"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <BookOpen size={16} />
            Runbooks
          </NavLink>
        </nav>

        <div className="health-pill" title="Backend & MongoDB connection health">
          <span className={`health-dot ${health.state}`} />
          <span>{health.label}</span>
        </div>
      </div>
    </header>
  );
}

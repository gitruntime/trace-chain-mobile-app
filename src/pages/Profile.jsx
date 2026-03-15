import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { ThemeContext } from '../App';

export default function Profile() {
  const navigate = useNavigate();
  const user = api.getUser();
  const { theme, toggleTheme } = useContext(ThemeContext);

  const handleLogout = () => {
    api.logout();
    navigate('/login', { replace: true });
  };

  if (!user) return null;

  return (
    <div>
      <h2 className="page-title">Profile</h2>

      <div className="card">
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>
            {user.role === 'admin' ? '👑' : user.role === 'auditor' ? '🔍' : '🔧'}
          </div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{user.full_name || user.username}</div>
          <div style={{ fontSize: 14, color: 'var(--text-dim)', marginTop: 4 }}>@{user.username}</div>
          <span className={`badge ${user.role === 'admin' ? 'badge-red' : user.role === 'auditor' ? 'badge-yellow' : 'badge-blue'}`} style={{ marginTop: 8 }}>
            {user.role}
          </span>
        </div>
      </div>

      <div className="card">
        <div style={{ fontSize: 14, lineHeight: 2 }}>
          <div><strong>Email:</strong> {user.email || '—'}</div>
          <div><strong>Role:</strong> {user.role}</div>
          <div><strong>Status:</strong> {user.is_active ? '✅ Active' : '❌ Inactive'}</div>
          <div><strong>User ID:</strong> <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{user.id}</span></div>
        </div>
      </div>

      {/* Theme toggle */}
      <div className="card">
        <div className="card-title" style={{ marginBottom: 12 }}>Appearance</div>
        <div
          className="theme-toggle"
          onClick={toggleTheme}
          role="button"
          tabIndex={0}
        >
          <div className="theme-toggle-track">
            <div className="thumb">{theme === 'dark' ? '🌙' : '☀️'}</div>
          </div>
          <span className="theme-toggle-label">
            {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
          </span>
        </div>
      </div>

      <div className="card">
        <div className="card-title" style={{ marginBottom: 10 }}>App Info</div>
        <div style={{ fontSize: 13, color: 'var(--text-dim)', lineHeight: 1.8 }}>
          <div>TraceChain Field Scanner v1.0</div>
          <div>Smart Meter Supply Chain Tracking</div>
          <div>Powered by FastAPI + React</div>
        </div>
      </div>

      <button className="btn btn-danger" style={{ marginTop: 8 }} onClick={handleLogout}>
        Sign Out
      </button>
    </div>
  );
}

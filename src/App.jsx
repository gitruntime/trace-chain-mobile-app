import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate, useNavigate, useLocation } from 'react-router-dom';
import api from './api';

// Pages
import Login from './pages/Login';
import Home from './pages/Home';
import Trips from './pages/Trips';
import TripDetail from './pages/TripDetail';
import ContainerScan from './pages/ContainerScan';
import MeterVerify from './pages/MeterVerify';
import Profile from './pages/Profile';

export const ToastContext = createContext();

function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </ToastContext.Provider>
  );
}

export const ThemeContext = createContext();

function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('tc_theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('tc_theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark');

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// Protected route wrapper
function ProtectedRoute({ children }) {
  const user = api.getUser();
  if (!user || !api.token) return <Navigate to="/login" replace />;
  return children;
}

// Bottom navigation
function BottomNav() {
  return (
    <nav className="bottom-nav">
      <NavLink to="/home" className={({ isActive }) => isActive ? 'active' : ''}>
        <span className="nav-icon">🏠</span>
        Home
      </NavLink>
      <NavLink to="/trips" className={({ isActive }) => isActive ? 'active' : ''}>
        <span className="nav-icon">🚛</span>
        Trips
      </NavLink>
      <NavLink to="/scan" className={({ isActive }) => isActive ? 'active' : ''}>
        <span className="nav-icon">📷</span>
        Scan
      </NavLink>
      <NavLink to="/profile" className={({ isActive }) => isActive ? 'active' : ''}>
        <span className="nav-icon">👤</span>
        Profile
      </NavLink>
    </nav>
  );
}

// Top bar
function TopBar() {
  const user = api.getUser();
  const { theme, toggleTheme } = useContext(ThemeContext);
  return (
    <header className="topbar">
      <div>
        <span className="logo">⛓ TraceChain</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          onClick={toggleTheme}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontSize: 20, padding: 4, lineHeight: 1,
          }}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
        {user && <span className="user-badge">{user.role}</span>}
      </div>
    </header>
  );
}

// Main layout
function AppLayout({ children }) {
  return (
    <>
      <TopBar />
      <main className="page container">
        {children}
      </main>
      <BottomNav />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/home" element={
              <ProtectedRoute><AppLayout><Home /></AppLayout></ProtectedRoute>
            } />
            <Route path="/trips" element={
              <ProtectedRoute><AppLayout><Trips /></AppLayout></ProtectedRoute>
            } />
            <Route path="/trips/:id" element={
              <ProtectedRoute><AppLayout><TripDetail /></AppLayout></ProtectedRoute>
            } />
            <Route path="/scan" element={
              <ProtectedRoute><AppLayout><ContainerScan /></AppLayout></ProtectedRoute>
            } />
            <Route path="/scan/:scanId/verify" element={
              <ProtectedRoute><AppLayout><MeterVerify /></AppLayout></ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute><AppLayout><Profile /></AppLayout></ProtectedRoute>
            } />
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

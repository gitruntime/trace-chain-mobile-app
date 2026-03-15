import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function Home() {
  const [stats, setStats] = useState(null);
  const [activeTrips, setActiveTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const user = api.getUser();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [s, trips] = await Promise.all([
        api.getDashboardStats(),
        api.getActiveTrips().catch(() => []),
      ]);
      setStats(s);
      setActiveTrips(trips);
    } catch (err) {
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <h2 className="page-title">Welcome, {user?.full_name || user?.username}</h2>

      {/* Quick stats */}
      {stats && (
        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.active_trips || 0}</div>
            <div className="stat-label">Active Trips</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.total_meters || 0}</div>
            <div className="stat-label">Meters</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.total_meter_boxes || 0}</div>
            <div className="stat-label">Meter Boxes</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.total_containers || 0}</div>
            <div className="stat-label">Containers</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.total_seals || 0}</div>
            <div className="stat-label">Seals</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.open_alerts || 0}</div>
            <div className="stat-label">Alerts</div>
          </div>
        </div>
      )}

      {/* Quick actions */}
      <div className="card">
        <div className="card-title" style={{ marginBottom: 12 }}>Quick Actions</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="btn btn-primary btn-lg" onClick={() => navigate('/scan')}>
            📷 Scan Container
          </button>
          <button className="btn btn-outline" onClick={() => navigate('/trips')}>
            🚛 View Active Trips
          </button>
        </div>
      </div>

      {/* Active trips list */}
      {activeTrips.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 10 }}>Active Trips</h3>
          {activeTrips.map(trip => (
            <div
              key={trip.id}
              className="card"
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(`/trips/${trip.id}`)}
            >
              <div className="card-header">
                <span className="card-title">{trip.trip_code}</span>
                <span className={`badge ${trip.status === 'IN_TRANSIT' ? 'badge-blue' : 'badge-yellow'}`}>
                  {trip.status}
                </span>
              </div>
              <div className="card-subtitle">
                {trip.start_location?.name} → {trip.end_location?.name}
              </div>
              {trip.truck && (
                <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 4 }}>
                  🚛 {trip.truck.truck_code} {trip.truck.driver_name && `• ${trip.truck.driver_name}`}
                </div>
              )}
              {/* Progress */}
              <div style={{ marginTop: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-dim)' }}>Progress</span>
                  <span style={{ color: 'var(--primary)' }}>{trip.progress_percent || 0}%</span>
                </div>
                <div className="progress-bar">
                  <div className="fill" style={{ width: `${trip.progress_percent || 0}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function Trips() {
  const [trips, setTrips] = useState([]);
  const [filter, setFilter] = useState('active');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => { loadTrips(); }, [filter]);

  const loadTrips = async () => {
    setLoading(true);
    try {
      if (filter === 'active') {
        const data = await api.getActiveTrips();
        setTrips(data);
      } else {
        const data = await api.getAllTrips(filter === 'all' ? null : filter);
        setTrips(data);
      }
    } catch (err) {
    } finally {
      setLoading(false);
    }
  };

  const statusBadge = (s) => {
    const map = {
      PLANNED: 'badge-gray', STARTED: 'badge-yellow',
      IN_TRANSIT: 'badge-blue', COMPLETED: 'badge-green',
      CANCELLED: 'badge-red',
    };
    return map[s] || 'badge-gray';
  };

  return (
    <div>
      <h2 className="page-title">Trips</h2>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 16, overflowX: 'auto' }}>
        {['active', 'PLANNED', 'COMPLETED', 'all'].map(f => (
          <button
            key={f}
            className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-outline'}`}
            style={{ width: 'auto', whiteSpace: 'nowrap' }}
            onClick={() => setFilter(f)}
          >
            {f === 'active' ? '🔴 Active' : f === 'all' ? 'All' : f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="spinner" />
      ) : trips.length === 0 ? (
        <div className="empty-state">
          <div className="icon">🚛</div>
          <p>No trips found</p>
        </div>
      ) : (
        trips.map(trip => (
          <div
            key={trip.id}
            className="card"
            style={{ cursor: 'pointer' }}
            onClick={() => navigate(`/trips/${trip.id}`)}
          >
            <div className="card-header">
              <span className="card-title">{trip.trip_code}</span>
              <span className={`badge ${statusBadge(trip.status)}`}>{trip.status}</span>
            </div>
            <div className="card-subtitle">
              {trip.start_location?.name || '—'} → {trip.end_location?.name || '—'}
            </div>
            {trip.truck && (
              <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 4 }}>
                🚛 {trip.truck?.truck_code}
              </div>
            )}
            {trip.progress_percent != null && (
              <div style={{ marginTop: 8 }}>
                <div className="progress-bar">
                  <div className="fill" style={{ width: `${trip.progress_percent}%` }} />
                </div>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}

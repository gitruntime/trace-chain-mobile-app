import React, { useEffect, useState, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { ToastContext } from '../App';

export default function TripDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const showToast = useContext(ToastContext);
  const [trip, setTrip] = useState(null);
  const [verification, setVerification] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadTrip(); }, [id]);

  const loadTrip = async () => {
    try {
      const [t, v] = await Promise.all([
        api.getTripLive(id),
        api.getTripVerification(id).catch(() => null),
      ]);
      setTrip(t);
      setVerification(v);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const statusBadge = (s) => {
    const map = {
      PLANNED: 'badge-gray', STARTED: 'badge-yellow',
      IN_TRANSIT: 'badge-blue', COMPLETED: 'badge-green',
      PENDING: 'badge-gray', REACHED: 'badge-green', SKIPPED: 'badge-red',
    };
    return map[s] || 'badge-gray';
  };

  if (loading) return <div className="spinner" />;
  if (!trip) return <div className="empty-state"><p>Trip not found</p></div>;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button className="btn btn-outline btn-sm" style={{ width: 'auto' }} onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h2 className="page-title" style={{ margin: 0 }}>{trip.trip_code}</h2>
      </div>

      {/* Trip info card */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Trip Info</span>
          <span className={`badge ${statusBadge(trip.status)}`}>{trip.status}</span>
        </div>
        <div style={{ fontSize: 14, lineHeight: 1.8 }}>
          <div>📍 <strong>From:</strong> {trip.start_location?.name}</div>
          <div>🏁 <strong>To:</strong> {trip.end_location?.name}</div>
          {trip.truck && <div>🚛 <strong>Truck:</strong> {trip.truck.truck_code} {trip.truck.driver_name && `(${trip.truck.driver_name})`}</div>}
          <div>📦 <strong>Containers:</strong> {trip.containers?.length || 0}</div>
        </div>
        {/* Progress */}
        <div style={{ marginTop: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
            <span style={{ color: 'var(--text-dim)' }}>Journey Progress</span>
            <span style={{ color: 'var(--primary)' }}>{trip.progress_percent || 0}%</span>
          </div>
          <div className="progress-bar">
            <div className="fill" style={{ width: `${trip.progress_percent || 0}%` }} />
          </div>
        </div>
      </div>

      {/* Scan action */}
      {(trip.status === 'STARTED' || trip.status === 'IN_TRANSIT') && (
        <button
          className="btn btn-primary btn-lg"
          style={{ marginBottom: 16 }}
          onClick={() => navigate('/scan', { state: { tripId: trip.id } })}
        >
          📷 Scan Container at Checkpoint
        </button>
      )}

      {/* Checkpoint timeline */}
      {trip.checkpoints && trip.checkpoints.length > 0 && (
        <div className="card">
          <div className="card-title" style={{ marginBottom: 12 }}>Checkpoints</div>
          <div className="checkpoint-list">
            {trip.checkpoints.map((cp, i) => {
              const isReached = cp.status === 'REACHED';
              const isPending = cp.status === 'PENDING';
              const isNext = isPending && (i === 0 || trip.checkpoints[i - 1]?.status === 'REACHED');
              return (
                <div key={cp.id} className="checkpoint-item">
                  <div className="checkpoint-line">
                    <div className={`checkpoint-dot ${isReached ? 'reached' : isNext ? 'current' : ''}`} />
                    {i < trip.checkpoints.length - 1 && (
                      <div className={`checkpoint-connector ${isReached ? 'done' : ''}`} />
                    )}
                  </div>
                  <div className="checkpoint-info">
                    <div className="checkpoint-name">
                      {cp.location?.name || `Checkpoint ${cp.sequence}`}
                    </div>
                    <div className="checkpoint-type">{cp.checkpoint_type}</div>
                    {isReached && cp.reached_at && (
                      <div className="checkpoint-meta">
                        ✓ Reached {new Date(cp.reached_at).toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Verification summary */}
      {verification && verification.length > 0 && (
        <div className="card">
          <div className="card-title" style={{ marginBottom: 12 }}>Verification Status</div>
          {verification.map((cp, i) => (
            <div key={cp.checkpoint_id} style={{ marginBottom: i < verification.length - 1 ? 16 : 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontWeight: 600, fontSize: 14 }}>{cp.checkpoint_name}</span>
                <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                  {cp.containers_scanned}/{cp.containers_total} containers
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: 'var(--text-dim)' }}>Meters verified</span>
                <span style={{ color: cp.meters_verified === cp.meters_total ? 'var(--success)' : 'var(--warning)' }}>
                  {cp.meters_verified}/{cp.meters_total}
                </span>
              </div>
              <div className={`progress-bar ${cp.meters_verified === cp.meters_total ? 'success' : ''}`}>
                <div
                  className="fill"
                  style={{ width: `${cp.meters_total > 0 ? (cp.meters_verified / cp.meters_total) * 100 : 0}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Container list */}
      {trip.containers && trip.containers.length > 0 && (
        <div className="card">
          <div className="card-title" style={{ marginBottom: 12 }}>Containers</div>
          {trip.containers.map(c => (
            <div key={c.id} className="meter-item">
              <div>
                <div className="meter-id">📦 {c.container_code}</div>
                <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>Cap: {c.capacity || '—'}</div>
              </div>
              <span className={`badge ${c.status === 'loaded' ? 'badge-blue' : 'badge-gray'}`}>
                {c.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

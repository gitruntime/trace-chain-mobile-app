import React, { useEffect, useState, useContext, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { ToastContext } from '../App';
import { parseTraceChainQR } from '../qrValidator';

export default function MeterVerify() {
  const { scanId } = useParams();
  const navigate = useNavigate();
  const showToast = useContext(ToastContext);
  const html5QrRef = useRef(null);

  const [scan, setScan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [invalidQR, setInvalidQR] = useState(false);

  useEffect(() => {
    loadScan();
    return () => { stopCamera(); };
  }, [scanId]);

  const loadScan = async () => {
    try {
      const data = await api.getContainerScanStatus(scanId);
      setScan(data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const startCamera = async () => {
    setScanning(true);
    setInvalidQR(false);
    setCameraError('');

    // Check secure context (HTTPS required for camera on mobile)
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera requires HTTPS. Please access via https:// URL.');
      setScanning(false);
      return;
    }

    // Request camera permission (triggers browser prompt)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      stream.getTracks().forEach(t => t.stop());
    } catch (err) {
      setCameraError(err.name === 'NotAllowedError'
        ? 'Camera permission denied.'
        : 'Camera not available: ' + err.message);
      setScanning(false);
      return;
    }

    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const scanner = new Html5Qrcode('meter-qr-reader');
      html5QrRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
          experimentalFeatures: { useBarCodeDetectorIfSupported: true },
        },
        (decodedText) => {
          handleMeterScan(decodedText);
          // Don't stop camera — keep scanning multiple meters
        },
        () => {}
      );
    } catch (err) {
      showToast('Camera not available', 'error');
      setScanning(false);
    }
  };

  const stopCamera = () => {
    if (html5QrRef.current) {
      html5QrRef.current.stop().catch(() => {});
      html5QrRef.current = null;
    }
    setScanning(false);
  };

  const handleMeterScan = async (code) => {
    if (verifying) return;
    setInvalidQR(false);

    const qr = parseTraceChainQR(code);
    if (!qr.valid) {
      setInvalidQR(true);
      showToast('Please scan a valid TraceChain QR code', 'error');
      setTimeout(() => setInvalidQR(false), 2500);
      return;
    }
    if (qr.type !== 'meter') {
      showToast(`This is a ${qr.type} QR. Please scan a meter QR here.`, 'error');
      return;
    }
    await verifyMeter(qr.code);
  };

  const verifyMeter = async (meterId) => {
    if (!meterId.trim()) return;
    setVerifying(true);
    try {
      await api.verifyMeter(scanId, meterId);
      showToast(`Meter ${meterId} verified ✓`, 'success');
      setManualCode('');
      // Reload status
      const data = await api.getContainerScanStatus(scanId);
      setScan(data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setVerifying(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    verifyMeter(manualCode);
  };

  if (loading) return <div className="spinner" />;
  if (!scan) return <div className="empty-state"><p>Scan not found</p></div>;

  const allVerified = scan.verified_meters >= scan.total_meters && scan.total_meters > 0;
  const meters = scan.meters || [];

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button className="btn btn-outline btn-sm" style={{ width: 'auto' }} onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h2 className="page-title" style={{ margin: 0 }}>Verify Meters</h2>
      </div>

      {/* Status card */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">📦 {scan.container_code}</span>
          <span className={`badge ${allVerified ? 'badge-green' : 'badge-yellow'}`}>
            {allVerified ? 'COMPLETE' : scan.status}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
          <span style={{ color: 'var(--text-dim)' }}>Meters verified</span>
          <span style={{ fontWeight: 700, color: allVerified ? 'var(--success)' : 'var(--primary)' }}>
            {scan.verified_meters} / {scan.total_meters}
          </span>
        </div>
        <div className={`progress-bar ${allVerified ? 'success' : ''}`}>
          <div
            className="fill"
            style={{ width: `${scan.total_meters > 0 ? (scan.verified_meters / scan.total_meters) * 100 : 0}%` }}
          />
        </div>
      </div>

      {/* All verified celebration */}
      {allVerified && (
        <div className="scan-result" style={{ padding: 16, marginBottom: 12 }}>
          <div className="icon">🎉</div>
          <div className="title" style={{ color: 'var(--success)' }}>All Meters Verified!</div>
          <div className="desc">Container verification is complete</div>
          <button
            className="btn btn-primary"
            style={{ marginTop: 16 }}
            onClick={() => navigate('/scan')}
          >
            Scan Next Container
          </button>
        </div>
      )}

      {/* Scanner (only if not all verified) */}
      {!allVerified && (
        <div className="card">
          <div className="card-title" style={{ marginBottom: 10 }}>Scan Meter QR</div>

          {scanning ? (
            <div>
              <div id="meter-qr-reader" className="scanner-wrapper" style={{ minHeight: 280 }} />
              {invalidQR && (
                <div className="invalid-qr-banner">
                  ⚠️ Please scan a valid TraceChain QR code
                </div>
              )}
              <button
                className="btn btn-outline btn-sm"
                style={{ marginTop: 10 }}
                onClick={stopCamera}
              >
                Stop Camera
              </button>
            </div>
          ) : (
            <>
              <button
                className="btn btn-primary"
                onClick={startCamera}
              >
                📷 Scan Meter QR Code
              </button>
              {cameraError && (
                <div style={{ marginTop: 8, padding: '8px 12px', background: 'rgba(239,68,68,.1)', borderRadius: 8, color: 'var(--danger)', fontSize: 12 }}>
                  {cameraError}
                </div>
              )}
            </>
          )}

          <div style={{ textAlign: 'center', margin: '12px 0', color: 'var(--text-dim)', fontSize: 13 }}>
            — or enter meter ID —
          </div>

          <form onSubmit={handleManualSubmit} className="manual-entry">
            <input
              className="form-input"
              placeholder="Meter ID (e.g. MTR-001)"
              value={manualCode}
              onChange={e => setManualCode(e.target.value)}
            />
            <button
              className="btn btn-success btn-sm"
              type="submit"
              disabled={verifying || !manualCode.trim()}
            >
              {verifying ? '...' : 'Verify'}
            </button>
          </form>
        </div>
      )}

      {/* Meter list */}
      <div className="card">
        <div className="card-title" style={{ marginBottom: 8 }}>Meter List</div>
        {meters.map(m => (
          <div key={m.id} className="meter-item">
            <div>
              <span className="meter-id">{m.meter_id}</span>
              {m.verified_at && (
                <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>
                  {new Date(m.verified_at).toLocaleTimeString()}
                </div>
              )}
            </div>
            <span className={`badge ${m.status === 'VERIFIED' ? 'badge-green' : 'badge-gray'}`}>
              {m.status === 'VERIFIED' ? '✓ Verified' : 'Pending'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

import React, { useState, useEffect, useContext, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../api';
import { ToastContext } from '../App';
import { parseTraceChainQR, isValidTraceChainCode } from '../qrValidator';

export default function ContainerScan() {
  const navigate = useNavigate();
  const location = useLocation();
  const showToast = useContext(ToastContext);
  const scannerRef = useRef(null);
  const html5QrRef = useRef(null);

  const [step, setStep] = useState('select'); // select | scan | result
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const [invalidQR, setInvalidQR] = useState(false);

  useEffect(() => {
    loadLocations();
    return () => { stopCamera(); };
  }, []);

  const loadLocations = async () => {
    try {
      const data = await api.getLocations();
      setLocations(data);
    } catch (err) {
    }
  };

  const startCamera = async () => {
    setStep('scan');
    setScanning(true);
    setInvalidQR(false);
    setCameraError('');

    // Check secure context (HTTPS required for camera on mobile)
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera requires HTTPS. Please access via https:// URL.');
      setScanning(false);
      setStep('select');
      return;
    }

    // Request camera permission first (triggers browser prompt)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      stream.getTracks().forEach(t => t.stop());
    } catch (err) {
      const msg = err.name === 'NotAllowedError'
        ? 'Camera permission denied. Please allow camera in browser settings.'
        : err.name === 'NotFoundError'
          ? 'No camera found on this device.'
          : 'Camera not available: ' + err.message;
      setCameraError(msg);
      setScanning(false);
      setStep('select');
      return;
    }

    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const scanner = new Html5Qrcode('qr-reader');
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
          handleScan(decodedText);
        },
        () => {}
      );
    } catch (err) {
      setCameraError('Could not start camera: ' + (err.message || err));
      setScanning(false);
      setStep('select');
    }
  };

  const stopCamera = () => {
    if (html5QrRef.current) {
      html5QrRef.current.stop().catch(() => {});
      html5QrRef.current = null;
    }
    setScanning(false);
  };

  const handleScan = async (code) => {
    if (submitting) return;
    setInvalidQR(false);

    // Parse TraceChain QR
    const qr = parseTraceChainQR(code);
    if (!qr.valid) {
      setInvalidQR(true);
      showToast('Please scan a valid TraceChain QR code', 'error');
      // Don't stop camera — let them scan again
      setTimeout(() => setInvalidQR(false), 2500);
      return;
    }

    // Accept container, truck, or unknown (UUID) QR on this page — backend validates
    if (qr.type === 'meter') {
      showToast('This is a meter QR. Please scan a container QR here.', 'error');
      setTimeout(() => setInvalidQR(false), 2500);
      return;
    }

    stopCamera();
    await submitScan(qr.code);
  };

  const submitScan = async (containerId) => {
    if (!containerId.trim()) {
      showToast('Enter a container code', 'error');
      return;
    }
    setSubmitting(true);
    try {
      // Get GPS position
      let lat = null, lon = null;
      try {
        const pos = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
        );
        lat = pos.coords.latitude;
        lon = pos.coords.longitude;
      } catch { /* GPS not available */ }

      const data = await api.containerScan(
        containerId,
        selectedLocation || null,
        lat,
        lon
      );
      setResult(data);
      setStep('result');
      if (data.already_scanned) {
        showToast('Container already scanned in this trip', 'warning');
      } else {
        showToast('Container scanned successfully!', 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
      setStep('select');
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    stopCamera();
    submitScan(manualCode);
  };


  if (step === 'result' && result) {
    const metersToVerify = result.meters_to_verify || [];
    return (
      <div>
        <div className="scan-result">
          <div className="icon">{result.already_scanned ? '🔄' : '✅'}</div>
          <div className="title">{result.already_scanned ? 'Container Already Scanned' : 'Container Scanned'}</div>
          <div className="desc">{result.container_code}</div>
          {result.already_scanned && (
            <div style={{ color: 'var(--warning)', fontSize: 13, marginTop: 4 }}>
              This container was already scanned in the current trip.
              You can still verify meters below.
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Scan Details</span>
            <span className="badge badge-green">{result.status || 'SCANNED'}</span>
          </div>
          <div style={{ fontSize: 14, lineHeight: 1.8 }}>
            {result.trip_id && <div>🚛 Trip linked</div>}
            {result.checkpoint_id && <div>📍 Checkpoint matched</div>}
            <div>📦 Meters to verify: <strong>{metersToVerify.length}</strong></div>
          </div>
        </div>

        {metersToVerify.length > 0 && result.scan_id && (
          <>
            <button
              className="btn btn-success btn-lg"
              style={{ marginBottom: 12 }}
              onClick={() => navigate(`/scan/${result.scan_id}/verify`)}
            >
              ✓ Verify {metersToVerify.length} Meters Now
            </button>

            <div className="card">
              <div className="card-title" style={{ marginBottom: 8 }}>Meters in Container</div>
              {metersToVerify.map(m => (
                <div key={m.id} className="meter-item">
                  <span className="meter-id">{m.meter_id}</span>
                  <span className={`badge ${m.status === 'VERIFIED' ? 'badge-green' : 'badge-gray'}`}>
                    {m.status}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        <button className="btn btn-outline" onClick={() => { setStep('select'); setResult(null); setManualCode(''); }}>
          Scan Another Container
        </button>
      </div>
    );
  }

  return (
    <div>
      <h2 className="page-title">Scan Container</h2>

      {/* Step 1: Location select */}
      <div className="card">
        <div className="card-title" style={{ marginBottom: 10 }}>1. Select Location (optional)</div>
        <select
          className="form-select"
          value={selectedLocation}
          onChange={e => setSelectedLocation(e.target.value)}
        >
          <option value="">— Auto-detect from GPS —</option>
          {locations.map(loc => (
            <option key={loc.id} value={loc.id}>
              {loc.name} ({loc.location_type})
            </option>
          ))}
        </select>
      </div>

      {/* Step 2: Scan */}
      <div className="card">
        <div className="card-title" style={{ marginBottom: 10 }}>2. Scan Container QR</div>

        {scanning ? (
          <div>
            <div id="qr-reader" ref={scannerRef} className="scanner-wrapper" style={{ minHeight: 280 }} />
            {invalidQR && (
              <div className="invalid-qr-banner">
                ⚠️ Please scan a valid TraceChain QR code
              </div>
            )}
            <button
              className="btn btn-outline btn-sm"
              style={{ marginTop: 10 }}
              onClick={() => { stopCamera(); setStep('select'); }}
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
              📷 Open Camera Scanner
            </button>
            {cameraError && (
              <div style={{ marginTop: 8, padding: '8px 12px', background: 'rgba(239,68,68,.1)', borderRadius: 8, color: 'var(--danger)', fontSize: 12 }}>
                {cameraError}
              </div>
            )}
          </>
        )}

        <div style={{ textAlign: 'center', margin: '14px 0', color: 'var(--text-dim)', fontSize: 13 }}>
          — or enter manually —
        </div>

        <form onSubmit={handleManualSubmit} className="manual-entry">
          <input
            className="form-input"
            placeholder="Container code (e.g. CONT-001)"
            value={manualCode}
            onChange={e => setManualCode(e.target.value)}
          />
          <button className="btn btn-primary btn-sm" type="submit" disabled={submitting || !manualCode.trim()}>
            {submitting ? '...' : 'Go'}
          </button>
        </form>
      </div>

      {submitting && (
        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <div className="spinner" />
          <p style={{ color: 'var(--text-dim)', fontSize: 13, marginTop: 8 }}>Processing scan...</p>
        </div>
      )}
    </div>
  );
}

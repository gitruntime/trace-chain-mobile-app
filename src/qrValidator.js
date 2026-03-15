// src/qrValidator.js — Validate TraceChain QR codes
// Accepted formats:
//   1. tracechain://<base64 JSON>  (cryptographic meter QR)
//   2. Plain codes matching: CONT-xxx, TRK-xxx, MTR-xxx
//   3. JSON with container_id/container_code, truck_code, meter_id fields

/**
 * Parse a scanned QR code and determine if it's a valid TraceChain QR.
 * Returns { valid, type, code, raw } or { valid: false }
 *   type = 'meter' | 'container' | 'truck'
 *   code = the extracted identifier to send to the API
 */
export function parseTraceChainQR(raw) {
  if (!raw || typeof raw !== 'string') return { valid: false };
  const trimmed = raw.trim();

  // 1. tracechain:// protocol (cryptographic meter QR)
  if (trimmed.startsWith('tracechain://')) {
    try {
      const b64 = trimmed.slice('tracechain://'.length);
      const decoded = JSON.parse(atob(b64.replace(/-/g, '+').replace(/_/g, '/')));
      if (decoded.m) {
        return { valid: true, type: 'meter', code: decoded.m, raw: trimmed };
      }
    } catch { /* fall through */ }
    return { valid: false };
  }

  // 1b. tracechain-box:// protocol (cryptographic meter box QR)
  if (trimmed.startsWith('tracechain-box://')) {
    try {
      const b64 = trimmed.slice('tracechain-box://'.length);
      const decoded = JSON.parse(atob(b64.replace(/-/g, '+').replace(/_/g, '/')));
      if (decoded.b) {
        return { valid: true, type: 'box', code: decoded.b, raw: trimmed };
      }
    } catch { /* fall through */ }
    return { valid: false };
  }

  // 2. tracechain-* QR codes (system-generated, various formats)
  if (trimmed.startsWith('tracechain-container-') || trimmed.startsWith('tracechain-cont-') || trimmed.startsWith('tracechain-cnt-')) {
    return { valid: true, type: 'container', code: trimmed, raw: trimmed };
  }
  if (trimmed.startsWith('tracechain-truck-') || trimmed.startsWith('tracechain-trk-')) {
    return { valid: true, type: 'truck', code: trimmed, raw: trimmed };
  }
  if (trimmed.startsWith('tracechain-meter-') || trimmed.startsWith('tracechain-mtr-')) {
    return { valid: true, type: 'meter', code: trimmed, raw: trimmed };
  }

  // 2. Try JSON payloads
  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed);
      // Meter QR JSON
      if (obj.meter_id) {
        return { valid: true, type: 'meter', code: obj.meter_id, raw: trimmed };
      }
      // Container QR JSON
      if (obj.container_id || obj.container_code) {
        return { valid: true, type: 'container', code: obj.container_id || obj.container_code, raw: trimmed };
      }
      // Truck QR JSON
      if (obj.truck_id || obj.truck_code) {
        return { valid: true, type: 'truck', code: obj.truck_id || obj.truck_code, raw: trimmed };
      }
    } catch { /* not JSON */ }
    return { valid: false };
  }

  // 3. Plain-text codes (case-insensitive prefix match)
  const upper = trimmed.toUpperCase();
  if (upper.startsWith('MTR-') || upper.startsWith('METER-') || upper.startsWith('TC-MTR-')) {
    return { valid: true, type: 'meter', code: trimmed, raw: trimmed };
  }
  if (upper.startsWith('BOX-') || upper.startsWith('MBOX-')) {
    return { valid: true, type: 'box', code: trimmed, raw: trimmed };
  }
  if (upper.startsWith('CONT-') || upper.startsWith('CONTAINER-') || upper.startsWith('CNT-') || upper.startsWith('TC-CONT-')) {
    return { valid: true, type: 'container', code: trimmed, raw: trimmed };
  }
  if (upper.startsWith('TRK-') || upper.startsWith('TRUCK-') || upper.startsWith('TC-TRK-')) {
    return { valid: true, type: 'truck', code: trimmed, raw: trimmed };
  }

  // 4. UUID-like strings — accept them (the backend will validate)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRegex.test(trimmed)) {
    // We can't determine type from UUID alone, treat as container on scan page, meter on verify page
    return { valid: true, type: 'unknown', code: trimmed, raw: trimmed };
  }

  // Nothing matched — invalid QR
  return { valid: false };
}

/**
 * Quick check if a manually entered code looks valid.
 */
export function isValidTraceChainCode(code) {
  if (!code) return false;
  const qr = parseTraceChainQR(code);
  return qr.valid;
}

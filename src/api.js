// src/api.js — API service for TraceChain Mobile
const BASE = import.meta.env.VITE_API_URL || '/api';

class ApiService {
  constructor() {
    this.token = localStorage.getItem('tc_token') || null;
  }

  setToken(token) {
    this.token = token;
    if (token) localStorage.setItem('tc_token', token);
    else localStorage.removeItem('tc_token');
  }

  getUser() {
    const raw = localStorage.getItem('tc_user');
    return raw ? JSON.parse(raw) : null;
  }

  setUser(user) {
    if (user) localStorage.setItem('tc_user', JSON.stringify(user));
    else localStorage.removeItem('tc_user');
  }

  async request(path, opts = {}) {
    const headers = { 'Content-Type': 'application/json', ...opts.headers };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    const res = await fetch(`${BASE}${path}`, { ...opts, headers });
    if (res.status === 401) {
      this.setToken(null);
      this.setUser(null);
      window.location.href = '/';
      throw new Error('Unauthorized');
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.detail || `HTTP ${res.status}`);
    }
    return res.json();
  }

  async login(username, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    this.setToken(data.access_token);
    this.setUser(data.user);
    return data;
  }

  logout() {
    this.setToken(null);
    this.setUser(null);
  }

  async getActiveTrips() {
    return this.request('/trips/active/list');
  }

  async getAllTrips(status) {
    const q = status ? `?status=${status}` : '';
    return this.request(`/trips/${q}`);
  }

  async getTripDetail(id) {
    return this.request(`/trips/${id}`);
  }

  async getTripLive(id) {
    return this.request(`/trips/${id}/live`);
  }

  async getTripVerification(id) {
    return this.request(`/trips/${id}/verification`);
  }

  async containerScan(containerId, locationId, lat, lon) {
    return this.request('/events/container-scan', {
      method: 'POST',
      body: JSON.stringify({
        container_id: containerId,
        location_id: locationId,
        latitude: lat || null,
        longitude: lon || null,
      }),
    });
  }

  async verifyMeter(containerScanId, meterId) {
    return this.request(`/events/meter-verify/${containerScanId}`, {
      method: 'POST',
      body: JSON.stringify({ meter_id: meterId }),
    });
  }

  async getContainerScanStatus(scanId) {
    return this.request(`/events/container-scan/${scanId}`);
  }

  async scanEvent(payload) {
    return this.request('/events/scan', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getLocations() {
    return this.request('/locations/');
  }

  async getDashboardStats() {
    return this.request('/dashboard/stats');
  }

  async getContainers() {
    return this.request('/containers/');
  }

  async getMeterBoxes(params = {}) {
    const q = new URLSearchParams(params).toString();
    return this.request(`/meter-boxes/${q ? '?' + q : ''}`);
  }

  async verifyBox(qrData) {
    return this.request('/meter-boxes/verify', {
      method: 'POST',
      body: JSON.stringify({ qr_data: qrData }),
    });
  }

  async getContainerSeals(params = {}) {
    const q = new URLSearchParams(params).toString();
    return this.request(`/container-seals/${q ? '?' + q : ''}`);
  }

  async verifySeal(sealNumber, containerId) {
    return this.request('/container-seals/verify', {
      method: 'POST',
      body: JSON.stringify({ seal_number: sealNumber, container_id: containerId }),
    });
  }
}

const api = new ApiService();
export default api;

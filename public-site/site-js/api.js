// NOHADA TRADING PLC — Public Website API Client
// Connects ONLY to public endpoints on backend/src/routes/reception.routes.js
window.NOHADA_API = {
  async trackShipment(query) {
    const res = await fetch('/api/track?q=' + encodeURIComponent(String(query || '').trim()));
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  },

  async submitReservation(payload) {
    const res = await fetch('/api/reception', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  }
};

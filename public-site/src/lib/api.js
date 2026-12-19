// Same-origin API client connected to backend/src/routes/reception.routes.js

export async function trackShipment(query) {
  const res = await fetch('/api/track?q=' + encodeURIComponent(String(query || '').trim()));
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function submitReservation(payload) {
  const res = await fetch('/api/reception', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

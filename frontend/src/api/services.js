import client from './client';

/** POST /api/auth/register — { name, email, password, phone } */
export function registerUser(payload) {
  return client.post('/api/auth/register', payload);
}

/** POST /api/auth/login — { email, password } -> { user, token } */
export function loginUser(payload) {
  return client.post('/api/auth/login', payload);
}

/** GET /api/hubs — public list of hubs (cached server-side, Task 5) */
export function fetchHubs() {
  return client.get('/api/hubs');
}

/** GET /api/parcels/my — auth: customer's own parcels */
export function fetchMyParcels() {
  return client.get('/api/parcels/my');
}

/** GET /api/parcels/agent — auth+agent: all parcels for the agent panel */
export function fetchAgentParcels() {
  return client.get('/api/parcels/agent');
}

/** POST /api/parcels — book a new parcel */
export function bookParcel(payload) {
  return client.post('/api/parcels', payload);
}

/** PATCH /api/parcels/:id/cancel — customer cancels a booked parcel */
export function cancelParcel(parcelId) {
  return client.patch(`/api/parcels/${parcelId}/cancel`);
}

/** PATCH /api/parcels/:id/status — agent advances the status */
export function updateParcelStatus(parcelId, status) {
  return client.patch(`/api/parcels/${parcelId}/status`, { status });
}

/** GET /api/parcels/track/:trackingId — public tracking lookup */
export function trackParcel(trackingId) {
  return client.get(`/api/parcels/track/${encodeURIComponent(trackingId.trim())}`);
}

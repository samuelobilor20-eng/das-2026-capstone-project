
// Frontend API client: communicates with the real backend.

const API_BASE = '';

const TOKEN_KEY = 'ticketing_auth_token';
const USER_KEY = 'ticketing_auth_user';

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getStoredUser() {
  const user = localStorage.getItem(USER_KEY);
  return user ? JSON.parse(user) : null;
}

function saveSession(data) {
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function currentUser() {
  return getStoredUser();
}

async function request(path, { method = 'GET', body, auth = false } = {}) {
  const headers = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getToken();

    if (!token) {
      const error = new Error('Please log in first.');
      error.status = 401;
      error.code = 'UNAUTHENTICATED';
      throw error;
    }

    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      data.error?.message ||
      data.message ||
      `Request failed (${response.status})`;

    const error = new Error(message);
    error.status = response.status;
    error.code = data.error?.code || data.code;
    throw error;
  }

  return data;
}

// Authentication

export async function signup({
  name,
  email,
  password,
  role = 'attendee',
}) {
  const data = await request('/api/auth/signup', {
    method: 'POST',
    body: { name, email, password, role },
  });

  saveSession(data);
  return data;
}

export async function login({ email, password, role }) {
  const data = await request('/api/auth/login', {
    method: 'POST',
    body: { email, password, role },
  });

  saveSession(data);
  return data;
}

export async function getMe() {
  return request('/api/auth/me', { auth: true });
}

// Events

export async function listEvents({
  q = '',
  city = '',
  maxPriceCents,
  onlyAvailable = false,
  sort = 'date',
} = {}) {
  const params = new URLSearchParams();

  if (q) params.set('q', q);
  if (city) params.set('city', city);

  if (maxPriceCents !== undefined) {
    params.set('maxPriceCents', String(maxPriceCents));
  }

  if (onlyAvailable) params.set('onlyAvailable', 'true');
  if (sort) params.set('sort', sort);

  const query = params.toString();

  return request(`/api/events${query ? `?${query}` : ''}`);
}

export async function getEvent(id) {
  return request(`/api/events/${encodeURIComponent(id)}`);
}

export async function getOrganizerDashboard() {
  return request('/api/organizer/dashboard', { auth: true });
}

// Create an event (organizer only)

export async function createEvent({
  title,
  city,
  venue,
  startsAt,
}) {
  return request('/api/events', {
    method: 'POST',
    auth: true,
    body: {
      title,
      city,
      venue,
      startsAt,
    },
  });
}

// Add a ticket tier to an event (organizer only)

export async function addEventTier(eventId, {
  name,
  priceCents,
  capacity,
}) {
  return request(
    `/api/events/${encodeURIComponent(eventId)}/tiers`,
    {
      method: 'POST',
      auth: true,
      body: {
        name,
        priceCents,
        capacity,
      },
    }
  );
}

// Publish an event (organizer only)

export async function publishEvent(eventId) {
  return request(
    `/api/events/${encodeURIComponent(eventId)}/publish`,
    {
      method: 'POST',
      auth: true,
    }
  );
}

// Bookings

export async function createBooking({ tierId, quantity }) {
  return request('/api/bookings', {
    method: 'POST',
    auth: true,
    body: { tierId, quantity },
  });
}

export async function pay(reference, paymentToken) {
  return request(`/api/bookings/${encodeURIComponent(reference)}/pay`, {
    method: 'POST',
    auth: true,
    body: { paymentToken },
  });
}

export async function getBookings() {
  return request('/api/bookings', { auth: true });
}

export async function getBooking(reference) {
  return request(`/api/bookings/${encodeURIComponent(reference)}`, {
    auth: true,
  });
}

export async function cancelBooking(reference) {
  return request(`/api/bookings/${encodeURIComponent(reference)}/cancel`, {
    method: 'POST',
    auth: true,
  });
}

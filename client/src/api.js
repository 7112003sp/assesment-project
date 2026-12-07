const API_BASE = import.meta.env.VITE_API_URL || '';

export const TIME_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

export function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function request(path, options = {}) {
  const token = localStorage.getItem('sweety_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || 'Request failed. Please try again.');
  }

  return data;
}

export const api = {
  register(payload) {
    return request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload) {
    return request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe() {
    return request('/api/auth/me');
  },

  getReadings(page = 1, limit = 10) {
    return request(`/api/readings?page=${page}&limit=${limit}`);
  },

  createReading(payload) {
    return request('/api/readings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateReading(id, payload) {
    return request(`/api/readings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteReading(id) {
    return request(`/api/readings/${id}`, {
      method: 'DELETE',
    });
  },

  getReports(date) {
    return request(`/api/reports?date=${encodeURIComponent(date)}`);
  },
};

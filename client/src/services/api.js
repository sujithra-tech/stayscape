import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('stayscape_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const serverMessage = error.response?.data?.message;
    const requestUrl = error.config?.url || '';

    // Notify AuthContext when a stored session token is rejected/expired
    if (
      status === 401 &&
      !requestUrl.includes('/auth/login') &&
      !requestUrl.includes('/auth/register') &&
      localStorage.getItem('stayscape_token')
    ) {
      window.dispatchEvent(new CustomEvent('stayscape:unauthorized'));
    }

    let message = serverMessage;
    if (!message) {
      if (error.code === 'ECONNABORTED') {
        message = 'Request timed out. Please check your connection and try again.';
      } else if (!error.response || status === 502 || status === 503 || status === 504) {
        message = 'Unable to reach the StayScape server. Please verify the backend is running.';
      } else if (status === 500) {
        message = 'Server error occurred. Please ensure the backend service is running.';
      } else {
        message = error.message || 'Something went wrong. Please try again.';
      }
    }

    return Promise.reject({
      ...error,
      friendlyMessage: message,
      statusCode: status,
    });
  }
);

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  getMe: () => api.get('/auth/me'),
  updateProfile: (payload) => api.patch('/auth/profile', payload),
  becomeHost: () => api.post('/auth/become-host'),
  getWishlist: () => api.get('/auth/wishlist'),
  toggleWishlist: (propertyId) => api.post(`/auth/wishlist/${propertyId}`),
};

export const propertyApi = {
  getAll: (params) => api.get('/properties', { params }),
  getMeta: () => api.get('/properties/meta'),
  getById: (id) => api.get(`/properties/${id}`),
  create: (formData) => api.post('/properties', formData),
  update: (id, formData) => api.put(`/properties/${id}`, formData),
  remove: (id) => api.delete(`/properties/${id}`),
};

export const bookingApi = {
  checkAvailability: (propertyId, params) =>
    api.get(`/bookings/availability/${propertyId}`, { params }),
  create: (payload) => api.post('/bookings', payload),
  getMyBookings: () => api.get('/bookings/my'),
  getById: (id) => api.get(`/bookings/${id}`),
  cancel: (id, reason) => api.patch(`/bookings/${id}/cancel`, { reason }),
};

export const reviewApi = {
  getByProperty: (propertyId) => api.get(`/reviews/property/${propertyId}`),
  getEligible: (propertyId) => api.get(`/reviews/eligible/${propertyId}`),
  create: (payload) => api.post('/reviews', payload),
  remove: (id) => api.delete(`/reviews/${id}`),
};

export const hostApi = {
  getDashboard: () => api.get('/host/dashboard'),
  updateBookingStatus: (id, status, reason) =>
    api.patch(`/host/bookings/${id}/status`, { status, reason }),
};

export default api;

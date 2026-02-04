import axios from 'axios';
import { API_BASE } from '../utils/config';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    // Token is set dynamically via setAuthToken
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Server responded with error status
      const message = error.response.data?.message || 'Something went wrong';
      error.message = message;
    } else if (error.request) {
      // Request made but no response
      error.message = 'Network error. Please check your connection.';
    }
    return Promise.reject(error);
  }
);

// Set auth token for all requests
export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
};

// Auth API
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
};

// Products API
// Products API
export const productsAPI = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
};

// Orders API
export const ordersAPI = {
  getMyOrders: () => api.get('/orders/my'),
  placeOrder: (items) => api.post('/orders', { items }),
  cancelOrder: (id) => api.patch(`/orders/${id}/cancel`),
  getById: (id) => api.get(`/orders/${id}`),
};
export const dealsAPI = {
  getAll: (params) => api.get('/deals', { params }),
  getActive: () => api.get('/deals', { params: { active: true } }),
  getById: (id) => api.get(`/deals/${id}`),
};

// Inventory API (for Retail items)
export const inventoryAPI = {
  getAll: () => api.get('/inventory'),
  getSaleItems: () => api.get('/inventory'), // Filter on client side
};

export const categoriesAPI = {
    getAll: () => api.get('/products/categories'), // Ensure this endpoint exists or derive
}

export default api;

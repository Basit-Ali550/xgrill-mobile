import axios from 'axios';
import { API_BASE } from '../utils/config';
const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);
let onUnauthorizedCallback = null;

export const setOnUnauthorized = (callback) => {
  onUnauthorizedCallback = callback;
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Check for 401 Unauthorized
    if (error.response && error.response.status === 401) {
      if (onUnauthorizedCallback) {
        // Prevent infinite loops if logout itself causes 401 (unlikely but safe)
        if (!originalRequest._retry) {
          originalRequest._retry = true;
          console.warn('🔒 401 Unauthorized detected. Triggering auto-logout.');
          onUnauthorizedCallback();
        }
      }
    }

    if (error.response) {
      const message = error.response.data?.message || 'Something went wrong';
      error.message = message;
    } else if (error.request) {
      error.message = 'Network error. Please check your connection.';
    }
    return Promise.reject(error);
  }
);
export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
};

export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
};
export const productsAPI = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
};

export const ordersAPI = {
  getMyOrders: (params) => api.get('/orders/my', { params }),
  placeOrder: (payload) => api.post('/orders', payload),
  cancelOrder: (id) => api.patch(`/orders/${id}/cancel`),
  getById: (id) => api.get(`/orders/${id}`),
  deleteItem: (orderId, itemId) => api.delete(`/orders/${orderId}/items/${itemId}`),
};
export const dealsAPI = {
  getAll: (params) => api.get('/deals', { params }),
  getActive: () => api.get('/deals', { params: { active: true } }),
  getById: (id) => api.get(`/deals/${id}`),
};

export const inventoryAPI = {
  getAll: () => api.get('/inventory'),
  getSaleItems: () => api.get('/inventory'), 
};

export const categoriesAPI = {
    getAll: () => api.get('/products/categories'),
}
export default api;

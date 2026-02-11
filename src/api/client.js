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
api.interceptors.response.use(
  (response) => response,
  (error) => {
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
  getMyOrders: () => api.get('/orders/my'),
  placeOrder: (payload) => api.post('/orders', payload),
  cancelOrder: (id) => api.patch(`/orders/${id}/cancel`),
  getById: (id) => api.get(`/orders/${id}`),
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
export const sessionsAPI = {
  start: (data) => api.post('/sessions/start', data),
  end: (id) => api.post(`/sessions/${id}/end`),
  get: (id) => api.get(`/sessions/${id}`),
};

export default api;

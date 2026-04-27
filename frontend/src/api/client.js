import axios from 'axios';

export const TOKEN_KEY = 'invoice_dashboard_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
    }

    return Promise.reject(error);
  }
);

export function readErrorMessage(error) {
  const firstValidationMessage = Object.values(error.response?.data?.errors ?? {})[0]?.[0];

  return (
    firstValidationMessage ||
    error.response?.data?.message ||
    error.message ||
    'Something went wrong.'
  );
}

export const authAPI = {
  login: (payload) => api.post('/auth/login', payload),
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

export const dashboardAPI = {
  getSummary: () => api.get('/dashboard/summary'),
};

export const invoiceAPI = {
  getInvoices: (params) => api.get('/invoices', { params }),
  createInvoice: (payload) => api.post('/invoices', payload),
  updateInvoice: (id, payload) => api.put(`/invoices/${id}`, payload),
  deleteInvoice: (id) => api.delete(`/invoices/${id}`),
  addPayment: (id, payload) => api.post(`/invoices/${id}/payments`, payload),
};

export const customerAPI = {
  getCustomers: (params) => api.get('/customers', { params }),
  createCustomer: (payload) => api.post('/customers', payload),
  updateCustomer: (id, payload) => api.put(`/customers/${id}`, payload),
  deleteCustomer: (id) => api.delete(`/customers/${id}`),
};

export default api;

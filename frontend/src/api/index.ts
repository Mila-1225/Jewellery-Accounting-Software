import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth
export const authApi = {
  login: (email: string, password: string) => api.post('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
};

// Rates
export const ratesApi = {
  today: () => api.get('/rates/today'),
  history: (params?: any) => api.get('/rates/history', { params }),
  byDate: (date: string) => api.get(`/rates/by-date/${date}`),
  fix: (data: any) => api.post('/rates', data),
  bulkFix: (data: any) => api.post('/rates/bulk', data),
  changeLog: (id: string) => api.get(`/rates/change-log/${id}`),
};

// Inventory
export const inventoryApi = {
  list: (params?: any) => api.get('/inventory', { params }),
  get: (id: string) => api.get(`/inventory/${id}`),
  create: (data: any) => api.post('/inventory', data),
  update: (id: string, data: any) => api.put(`/inventory/${id}`, data),
  delete: (id: string) => api.delete(`/inventory/${id}`),
  valuation: () => api.get('/inventory/valuation/total'),
  stockMovement: (data: any) => api.post('/inventory/stock-movement', data),
  categories: () => api.get('/inventory/categories/all'),
  createCategory: (data: any) => api.post('/inventory/categories', data),
};

// Billing
export const billingApi = {
  create: (data: any) => api.post('/billing', data),
  list: (params?: any) => api.get('/billing', { params }),
  get: (id: string) => api.get(`/billing/${id}`),
  cancel: (id: string) => api.patch(`/billing/${id}/cancel`),
};

// Customers
export const customersApi = {
  list: (params?: any) => api.get('/customers', { params }),
  get: (id: string) => api.get(`/customers/${id}`),
  create: (data: any) => api.post('/customers', data),
  update: (id: string, data: any) => api.put(`/customers/${id}`, data),
  schemes: (id: string) => api.get(`/customers/${id}/schemes`),
  createScheme: (data: any) => api.post('/customers/schemes', data),
  payInstallment: (schemeId: string, data: any) => api.post(`/customers/schemes/${schemeId}/installment`, data),
};

// Accounting
export const accountingApi = {
  ledger: (customerId: string) => api.get(`/accounting/ledger/${customerId}`),
  dayBook: (params?: any) => api.get('/accounting/day-book', { params }),
  cashBook: (params?: any) => api.get('/accounting/cash-book', { params }),
  salesSummary: (params?: any) => api.get('/accounting/sales-summary', { params }),
  gstSummary: (params?: any) => api.get('/accounting/gst-summary', { params }),
  expenses: (params?: any) => api.get('/accounting/expenses', { params }),
  createExpense: (data: any) => api.post('/accounting/expenses', data),
  profitLoss: (params?: any) => api.get('/accounting/profit-loss', { params }),
};

// Reports
export const reportsApi = {
  dashboard: () => api.get('/reports/dashboard'),
  salesRegister: (params?: any) => api.get('/reports/sales-register', { params }),
  stockAging: () => api.get('/reports/stock-aging'),
};

// Admin
export const adminApi = {
  company: () => api.get('/admin/company'),
  updateCompany: (data: any) => api.put('/admin/company', data),
  backup: () => api.get('/admin/backup'),
  users: () => api.get('/users'),
  createUser: (data: any) => api.post('/users', data),
  updateUser: (id: string, data: any) => api.put(`/users/${id}`, data),
  deleteUser: (id: string) => api.delete(`/users/${id}`),
  branches: () => api.get('/branches'),
  createBranch: (data: any) => api.post('/branches', data),
};

// Employees
export const employeesApi = {
  list: (params?: any) => api.get('/employees', { params }),
  get: (id: string) => api.get(`/employees/${id}`),
  create: (data: any) => api.post('/employees', data),
  update: (id: string, data: any) => api.put(`/employees/${id}`, data),
  stats: () => api.get('/employees/stats/overview'),
  markAttendance: (data: any) => api.post('/employees/attendance', data),
  bulkAttendance: (data: any) => api.post('/employees/attendance/bulk', data),
  processSalary: (data: any) => api.post('/employees/salary', data),
};

// Cameras
export const camerasApi = {
  list: () => api.get('/cameras'),
  create: (data: any) => api.post('/cameras', data),
  update: (id: string, data: any) => api.put(`/cameras/${id}`, data),
  toggleRecording: (id: string) => api.patch(`/cameras/${id}/toggle-recording`),
  alerts: (params?: any) => api.get('/cameras/alerts', { params }),
  simulateAlert: (data: any) => api.post('/cameras/alerts/simulate', data),
  resolveAlert: (id: string) => api.patch(`/cameras/alerts/${id}/resolve`),
  stats: () => api.get('/cameras/stats/overview'),
};

// Payments (Simulation)
export const paymentsApi = {
  list: (params?: any) => api.get('/payments', { params }),
  simulate: (data: any) => api.post('/payments', data),
  status: (id: string) => api.get(`/payments/${id}/status`),
  refund: (id: string) => api.post(`/payments/${id}/refund`),
  stats: () => api.get('/payments/stats/overview'),
};

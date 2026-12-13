import { request } from './client'

export const authApi = {
  register: (payload) => request('POST', '/auth/register', { body: payload, auth: false }),
  login: (payload) => request('POST', '/auth/login', { body: payload, auth: false }),
  logout: () => request('POST', '/auth/logout'),
  refresh: (payload) => request('POST', '/auth/refresh', { body: payload, auth: false }),
  me: () => request('GET', '/auth/me'),
  forgotPassword: (payload) => request('POST', '/auth/forgotpassword', { body: payload, auth: false }),
  resetPassword: (payload) => request('POST', '/auth/reset-password', { body: payload, auth: false }),
  changePassword: (payload) => request('PATCH', '/auth/changepassword', { body: payload })
}

export const usersApi = {
  list: (params) => request('GET', '/users', { params }),
  create: (payload) => request('POST', '/users', { body: payload }),
  get: (id) => request('GET', `/users/${id}`),
  replace: (id, payload) => request('PUT', `/users/${id}`, { body: payload }),
  update: (id, payload) => request('PATCH', `/users/${id}`, { body: payload }),
  remove: (id) => request('DELETE', `/users/${id}`),
  assignRoles: (id, payload) => request('PUT', `/users/${id}/roles`, { body: payload })
}

export const rolesApi = {
  list: () => request('GET', '/roles'),
  create: (payload) => request('POST', '/roles', { body: payload }),
  get: (id) => request('GET', `/roles/${id}`),
  update: (id, payload) => request('PATCH', `/roles/${id}`, { body: payload }),
  remove: (id) => request('DELETE', `/roles/${id}`)
}

export const productsApi = {
  list: (params) => request('GET', '/products', { params }),
  create: (payload) => request('POST', '/products', { body: payload }),
  get: (id) => request('GET', `/products/${id}`),
  replace: (id, payload) => request('PUT', `/products/${id}`, { body: payload }),
  update: (id, payload) => request('PATCH', `/products/${id}`, { body: payload }),
  remove: (id) => request('DELETE', `/products/${id}`),
  search: (q) => request('GET', '/products/search', { params: { q } }),
  findBySku: (sku) => request('GET', `/products/sku/${encodeURIComponent(sku)}`),
  history: (id) => request('GET', `/products/${id}/history`),
  updateStatus: (id, status) => request('PATCH', `/products/${id}/status`, { body: { status } })
}

export const categoriesApi = {
  list: () => request('GET', '/categories'),
  create: (payload) => request('POST', '/categories', { body: payload }),
  get: (id) => request('GET', `/categories/${id}`),
  update: (id, payload) => request('PUT', `/categories/${id}`, { body: payload }),
  remove: (id) => request('DELETE', `/categories/${id}`),
  products: (id) => request('GET', `/categories/${id}/products`)
}

export const inventoryApi = {
  list: (params) => request('GET', '/inventory', { params }),
  getStock: (productId) => request('GET', `/inventory/${productId}`),
  updateSettings: (productId, payload) => request('PATCH', `/inventory/${productId}`, { body: payload }),
  stockIn: (payload) => request('POST', '/inventory/stock-in', { body: payload }),
  stockOut: (payload) => request('POST', '/inventory/stock-out', { body: payload }),
  adjust: (payload) => request('POST', '/inventory/adjustments', { body: payload }),
  transactions: (params) => request('GET', '/inventory/transactions', { params }),
  getTransaction: (id) => request('GET', `/inventory/transactions/${id}`),
  lowStock: () => request('GET', '/inventory/low-stock'),
  outOfStock: () => request('GET', '/inventory/out-ofstock'),
  summary: () => request('GET', '/inventory/summary'),
  productTransactions: (productId) => request('GET', `/inventory/${productId}/transactions`)
}

export const suppliersApi = {
  list: (params) => request('GET', '/suppliers', { params }),
  create: (payload) => request('POST', '/suppliers', { body: payload }),
  get: (id) => request('GET', `/suppliers/${id}`),
  update: (id, payload) => request('PUT', `/suppliers/${id}`, { body: payload }),
  remove: (id) => request('DELETE', `/suppliers/${id}`),
  products: (id) => request('GET', `/suppliers/${id}/products`),
  transactions: (id) => request('GET', `/suppliers/${id}/transactions`)
}

export const customersApi = {
  list: (params) => request('GET', '/customers', { params }),
  create: (payload) => request('POST', '/customers', { body: payload }),
  get: (id) => request('GET', `/customers/${id}`),
  replace: (id, payload) => request('PUT', `/customers/${id}`, { body: payload }),
  update: (id, payload) => request('PATCH', `/customers/${id}`, { body: payload }),
  remove: (id) => request('DELETE', `/customers/${id}`),
  search: (q) => request('GET', '/customers/search', { params: { q } }),
  orders: (id) => request('GET', `/customers/${id}/orders`),
  appointments: (id) => request('GET', `/customers/${id}/appointments`),
  history: (id) => request('GET', `/customers/${id}/history`)
}

export const ordersApi = {
  list: (params) => request('GET', '/orders', { params }),
  create: (payload) => request('POST', '/orders', { body: payload }),
  get: (id) => request('GET', `/orders/${id}`),
  update: (id, payload) => request('PATCH', `/orders/${id}`, { body: payload }),
  cancel: (id) => request('DELETE', `/orders/${id}`),
  updateStatus: (id, status) => request('PATCH', `/orders/${id}/status`, { body: { status } }),
  items: (id) => request('GET', `/orders/${id}/items`),
  addItem: (id, payload) => request('POST', `/orders/${id}/items`, { body: payload }),
  updateItem: (id, itemId, payload) => request('PATCH', `/orders/${id}/items/${itemId}`, { body: payload }),
  removeItem: (id, itemId) => request('DELETE', `/orders/${id}/items/${itemId}`),
  invoice: (id) => request('GET', `/orders/${id}/invoice`),
  statistics: () => request('GET', '/orders/statistics')
}

export const appointmentsApi = {
  list: (params) => request('GET', '/appointments', { params }),
  create: (payload) => request('POST', '/appointments', { body: payload }),
  get: (id) => request('GET', `/appointments/${id}`),
  replace: (id, payload) => request('PUT', `/appointments/${id}`, { body: payload }),
  update: (id, payload) => request('PATCH', `/appointments/${id}`, { body: payload }),
  remove: (id) => request('DELETE', `/appointments/${id}`),
  availability: (params) => request('GET', '/appointments/availability', { params }),
  calendar: (params) => request('GET', '/appointments/calendar', { params }),
  updateStatus: (id, status) => request('PATCH', `/appointments/${id}/status`, { body: { status } }),
  reschedule: (id, payload) => request('POST', `/appointments/${id}/reschedule`, { body: payload }),
  confirm: (id) => request('POST', `/appointments/${id}/confirm`),
  cancel: (id) => request('POST', `/appointments/${id}/cancel`),
  upcoming: () => request('GET', '/appointments/upcoming'),
  today: () => request('GET', '/appointments/today')
}

export const employeesApi = {
  list: (params) => request('GET', '/employees', { params }),
  create: (payload) => request('POST', '/employees', { body: payload }),
  get: (id) => request('GET', `/employees/${id}`),
  update: (id, payload) => request('PUT', `/employees/${id}`, { body: payload }),
  remove: (id) => request('DELETE', `/employees/${id}`),
  appointments: (id) => request('GET', `/employees/${id}/appointments`),
  availability: (id, params) => request('GET', `/employees/${id}/availability`, { params }),
  schedule: (id) => request('GET', `/employees/${id}/schedule`),
  setWorkingHours: (id, payload) => request('PUT', `/employees/${id}/working-hours`, { body: payload })
}

export const dashboardApi = {
  main: () => request('GET', '/dashboard'),
  inventory: () => request('GET', '/dashboard/inventory'),
  orders: () => request('GET', '/dashboard/orders'),
  appointments: () => request('GET', '/dashboard/appointments'),
  reportInventory: (params) => request('GET', '/reports/inventory', { params }),
  reportSales: (params) => request('GET', '/reports/sales', { params }),
  reportOrders: (params) => request('GET', '/reports/orders', { params }),
  reportAppointments: (params) => request('GET', '/reports/appointments', { params }),
  reportCustomers: (params) => request('GET', '/reports/customers', { params })
}

export const notificationsApi = {
  list: () => request('GET', '/notifications'),
  get: (id) => request('GET', `/notifications/${id}`),
  markRead: (id) => request('PATCH', `/notifications/${id}/read`),
  readAll: () => request('PATCH', '/notifications/readall'),
  remove: (id) => request('DELETE', `/notifications/${id}`),
  send: (payload) => request('POST', '/notifications/send', { body: payload })
}

export const aiApi = {
  chat: (payload) => request('POST', '/ai/chat', { body: payload }),
  searchProducts: (payload) => request('POST', '/ai/products/search', { body: payload }),
  productAvailability: (id) => request('GET', `/ai/products/${id}/availability`),
  createOrder: (payload) => request('POST', '/ai/orders', { body: payload }),
  getOrder: (id) => request('GET', `/ai/orders/${id}`),
  appointmentAvailability: (payload) => request('POST', '/ai/appointments/availability', { body: payload }),
  bookAppointment: (payload) => request('POST', '/ai/appointments', { body: payload }),
  getAppointment: (id) => request('GET', `/ai/appointments/${id}`),
  cancelAppointment: (id) => request('POST', `/ai/appointments/${id}/cancel`),
  lookupCustomer: (params) => request('GET', '/ai/customers/lookup', { params }),
  createCustomer: (payload) => request('POST', '/ai/customers', { body: payload }),
  businessInfo: () => request('GET', '/ai/business-info'),
  updateBusinessInfo: (payload) => request('PUT', '/ai/business-info', { body: payload }),
  services: () => request('GET', '/ai/services')
}

export const mcpApi = {
  invoke: (tool, args = {}) => request('POST', '/mcp', { body: { tool, arguments: args } })
}

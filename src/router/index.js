import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

import LoginView from '@/views/LoginView.vue'
import RegisterView from '@/views/RegisterView.vue'
import ForgotPasswordView from '@/views/ForgotPasswordView.vue'
import DashboardView from '@/views/DashboardView.vue'
import InventoryView from '@/views/InventoryView.vue'
import OrdersView from '@/views/OrdersView.vue'
import CustomersView from '@/views/CustomersView.vue'
import AppointmentsView from '@/views/AppointmentsView.vue'
import SuppliersView from '@/views/SuppliersView.vue'
import EmployeesView from '@/views/EmployeesView.vue'
import ReportsView from '@/views/ReportsView.vue'
import AiReceptionistView from '@/views/AiReceptionistView.vue'
import SettingsView from '@/views/SettingsView.vue'

const routes = [
  { path: '/login', name: 'login', component: LoginView, meta: { public: true } },
  { path: '/register', name: 'register', component: RegisterView, meta: { public: true } },
  { path: '/forgot-password', name: 'forgot-password', component: ForgotPasswordView, meta: { public: true } },
  {
    path: '/',
    name: 'dashboard',
    component: DashboardView,
    meta: { title: 'Dashboard', subtitle: 'Welcome back, here’s what’s happening today.' }
  },
  {
    path: '/inventory',
    name: 'inventory',
    component: InventoryView,
    meta: { title: 'Inventory', subtitle: 'Manage products, stock levels, and inventory transactions.' }
  },
  {
    path: '/orders',
    name: 'orders',
    component: OrdersView,
    meta: { title: 'Order', subtitle: 'Track customer orders, fulfillment status, and invoices.' }
  },
  {
    path: '/customers',
    name: 'customers',
    component: CustomersView,
    meta: { title: 'Customer', subtitle: 'Manage customer profiles, order history, and appointments.' }
  },
  {
    path: '/appointments',
    name: 'appointments',
    component: AppointmentsView,
    meta: { title: 'Appointments', subtitle: 'Schedule consultations, check slot availability, and manage bookings.' }
  },
  {
    path: '/suppliers',
    name: 'suppliers',
    component: SuppliersView,
    meta: { title: 'Suppliers', subtitle: 'Manage product vendors and procurement transactions.' }
  },
  {
    path: '/employees',
    name: 'employees',
    component: EmployeesView,
    meta: { title: 'Employees', subtitle: 'Manage staff schedules, roles, and working hours.' }
  },
  {
    path: '/reports',
    name: 'reports',
    component: ReportsView,
    meta: { title: 'Reports', subtitle: 'Analytics across inventory valuation, sales, orders, and customers.' }
  },
  {
    path: '/ai-receptionist',
    name: 'ai-receptionist',
    component: AiReceptionistView,
    meta: { title: 'AI Receptionist & MCP', subtitle: 'Test shared AI receptionist endpoints and MCP tools.' }
  },
  {
    path: '/settings',
    name: 'settings',
    component: SettingsView,
    meta: { title: 'Settings', subtitle: 'Manage business profile, users, roles, security, and API configuration.' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.initialized) {
    await auth.fetchMe()
  }
  if (!to.meta.public && !auth.isAuthenticated) {
    return { path: '/login' }
  }
  if (to.meta.public && auth.isAuthenticated) {
    return { path: '/' }
  }
  return true
})

export default router

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { dashboardApi, inventoryApi, ordersApi } from '@/api/services'
import { useToastStore } from '@/stores/toast'
import {
  Package,
  ShoppingCart,
  Users,
  AlertTriangle,
  TrendingUp,
  Calendar,
  ArrowUpRight
} from 'lucide-vue-next'

const router = useRouter()
const toast = useToastStore()

const loading = ref(true)
const summary = ref({
  total_products: 0,
  total_customers: 0,
  total_orders: 0,
  pending_orders: 0,
  low_stock_products: 0,
  today_appointments: 0,
  upcoming_appointments: 0,
  total_revenue: 0,
  weekly_sales: []
})
const lowStockItems = ref([])
const recentOrders = ref([])
const hoveredDay = ref(null)

const avatarColors = ['#2563eb', '#14b8a6', '#6366f1', '#0ea5e9', '#8b5cf6']

const salesSeries = computed(() => {
  if (summary.value.weekly_sales?.length) return summary.value.weekly_sales
  return [
    { day: 'Mon', amount: 2800 },
    { day: 'Tue', amount: 3400 },
    { day: 'Wed', amount: 3100 },
    { day: 'Thu', amount: 4200 },
    { day: 'Fri', amount: 3800 },
    { day: 'Sat', amount: 4900 },
    { day: 'Sun', amount: 2380 }
  ]
})

const maxSale = computed(() => {
  const max = Math.max(...salesSeries.value.map((d) => d.amount), 6000)
  return Math.ceil(max / 2000) * 2000
})

const peakDay = computed(() => {
  let best = salesSeries.value[0]?.day
  let max = -1
  for (const d of salesSeries.value) {
    if (d.amount > max) {
      max = d.amount
      best = d.day
    }
  }
  return best
})

function barHeight(amount) {
  return Math.max(8, Math.round((amount / maxSale.value) * 124))
}

function getInitials(name) {
  const parts = String(name || 'CU').trim().split(/\s+/)
  return parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : String(name || 'CU').slice(0, 2).toUpperCase()
}

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
}

function formatMoney(val) {
  return '$' + Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function statusBadgeClass(status) {
  if (status === 'completed') return 'badge-success'
  if (status === 'processing') return 'badge-info'
  if (status === 'pending') return 'badge-warning'
  if (status === 'cancelled') return 'badge-danger'
  return 'badge-neutral'
}

async function loadDashboard() {
  loading.value = true
  try {
    const [dashRes, lowRes, ordRes] = await Promise.all([
      dashboardApi.main(),
      inventoryApi.lowStock(),
      ordersApi.list({ page: 1, limit: 5, sort_by: 'created_at', order: 'desc' })
    ])
    summary.value = { ...summary.value, ...(dashRes.data || {}) }
    lowStockItems.value = (lowRes.data || []).slice(0, 4)
    recentOrders.value = (ordRes.data || []).slice(0, 5)
  } catch (err) {
    toast.error(err.message || 'Failed to load dashboard')
  } finally {
    loading.value = false
  }
}

onMounted(loadDashboard)
</script>

<template>
  <div>
    <div class="kpi-grid-4">
      <div class="kpi-card" style="cursor: pointer;" @click="router.push('/inventory')">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Total Products</div>
            <div class="kpi-value">{{ summary.total_products.toLocaleString() }}</div>
          </div>
          <div class="kpi-icon-box">
            <Package :size="22" />
          </div>
        </div>
        <div class="kpi-trend up">
          <TrendingUp :size="15" />
          <span>Active catalog items</span>
        </div>
      </div>

      <div class="kpi-card" style="cursor: pointer;" @click="router.push('/orders')">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Total Orders</div>
            <div class="kpi-value">{{ summary.total_orders.toLocaleString() }}</div>
          </div>
          <div class="kpi-icon-box">
            <ShoppingCart :size="22" />
          </div>
        </div>
        <div class="kpi-trend">
          <ArrowUpRight :size="15" style="color: var(--primary);" />
          <span>{{ summary.pending_orders }} pending fulfillment</span>
        </div>
      </div>

      <div class="kpi-card" style="cursor: pointer;" @click="router.push('/customers')">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Total Customers</div>
            <div class="kpi-value">{{ summary.total_customers.toLocaleString() }}</div>
          </div>
          <div class="kpi-icon-box">
            <Users :size="22" />
          </div>
        </div>
        <div class="kpi-trend up">
          <Calendar :size="15" />
          <span>{{ summary.today_appointments }} appointments today</span>
        </div>
      </div>

      <div class="kpi-card" style="cursor: pointer;" @click="router.push('/inventory?filter=low_stock')">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Low Stock Items</div>
            <div class="kpi-value">{{ summary.low_stock_products.toLocaleString() }}</div>
          </div>
          <div class="kpi-icon-box" :class="summary.low_stock_products > 0 ? 'warning' : ''">
            <AlertTriangle :size="22" />
          </div>
        </div>
        <div class="kpi-trend" :class="summary.low_stock_products > 0 ? 'warn' : 'up'">
          <AlertTriangle :size="15" />
          <span>{{ summary.low_stock_products > 0 ? 'Requires restock attention' : 'All stock healthy' }}</span>
        </div>
      </div>
    </div>

    <div class="dashboard-middle">
      <div class="card card-padded" style="display: flex; flex-direction: column; justify-content: space-between;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 12px;">
          <div>
            <h2 class="card-title">Sales Overview</h2>
            <p class="card-subtitle">Weekly revenue performance</p>
            <div style="font-size: 26px; font-weight: 700; color: #0f172a; margin-top: 8px;">
              {{ formatMoney(summary.total_revenue) }}
            </div>
          </div>
          <div style="font-size: 12px; color: var(--text-muted); background: var(--bg-page); padding: 6px 12px; border-radius: 8px;">
            {{ hoveredDay ? `${hoveredDay.day}: ${formatMoney(hoveredDay.amount)}` : `Peak Day: ${peakDay}` }}
          </div>
        </div>

        <div style="position: relative; margin-top: 22px; padding-left: 42px;">
          <div style="position: relative; height: 132px; display: flex; flex-direction: column; justify-content: space-between;">
            <div
              v-for="tick in [maxSale, Math.round(maxSale * 0.66), Math.round(maxSale * 0.33), 0]"
              :key="tick"
              style="position: relative; border-bottom: 1px solid #f1f5f9; height: 1px;"
            >
              <span
                style="position: absolute; left: -42px; top: -7px; font-size: 11px; color: #94a3b8;"
              >
                ${{ tick >= 1000 ? (tick / 1000).toFixed(0) + 'k' : tick }}
              </span>
            </div>

            <div
              style="position: absolute; inset: 0; display: grid; grid-template-columns: repeat(7, 1fr); align-items: end; gap: 12px; padding: 0 12px;"
            >
              <div
                v-for="item in salesSeries"
                :key="item.day"
                style="display: flex; flex-direction: column; align-items: center; cursor: pointer;"
                @mouseenter="hoveredDay = item"
                @mouseleave="hoveredDay = null"
              >
                <div
                  style="width: 36px; max-width: 100%; border-radius: 6px 6px 0 0; transition: height 0.25s ease, background 0.15s ease;"
                  :style="{
                    height: barHeight(item.amount) + 'px',
                    background: item.day === peakDay || hoveredDay?.day === item.day ? '#2563eb' : '#bfdbfe'
                  }"
                ></div>
              </div>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 12px; padding: 8px 12px 0;">
            <div
              v-for="item in salesSeries"
              :key="item.day + '-lbl'"
              style="text-align: center; font-size: 12px;"
              :style="{
                fontWeight: item.day === peakDay ? 600 : 400,
                color: item.day === peakDay ? '#0f172a' : '#64748b'
              }"
            >
              {{ item.day }}
            </div>
          </div>
        </div>
      </div>

      <div class="card card-padded">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px;">
          <h2 class="card-title">Low Stock Products</h2>
          <router-link to="/inventory" style="font-size: 13px; font-weight: 500; color: #2563eb;">
            View all
          </router-link>
        </div>

        <div v-if="lowStockItems.length === 0" class="empty-state" style="padding: 36px 12px;">
          No low stock alerts right now.
        </div>

        <div v-else style="display: flex; flex-direction: column;">
          <div
            v-for="(item, idx) in lowStockItems"
            :key="item.product_id"
            style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0;"
            :style="idx < lowStockItems.length - 1 ? { borderBottom: '1px solid #f1f5f9' } : {}"
          >
            <div style="display: flex; align-items: center; gap: 12px; min-width: 0;">
              <div
                style="width: 48px; height: 48px; border-radius: 10px; background: #dbeafe; color: #2563eb; display: flex; align-items: center; justify-content: center; flex-shrink: 0;"
              >
                <Package :size="22" />
              </div>
              <div style="min-width: 0;">
                <div style="font-size: 14px; font-weight: 600; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                  {{ item.name }}
                </div>
                <div style="font-size: 12px; color: #94a3b8; margin-top: 2px;">
                  SKU: {{ item.sku || 'N/A' }}
                </div>
                <div style="font-size: 12px; font-weight: 600; color: #dc2626; margin-top: 2px;">
                  {{ item.current_stock }} left
                </div>
              </div>
            </div>
            <button
              type="button"
              class="btn btn-sm btn-secondary"
              @click="router.push({ path: '/inventory', query: { restock: item.product_id } })"
            >
              Restock
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Recent Orders</h2>
        <router-link to="/orders" style="font-size: 13px; font-weight: 500; color: #2563eb;">
          View all orders
        </router-link>
      </div>

      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>ORDER ID</th>
              <th>CUSTOMER</th>
              <th>DATE</th>
              <th>AMOUNT</th>
              <th>STATUS</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!loading && recentOrders.length === 0">
              <td colspan="5" class="empty-state">No recent orders found.</td>
            </tr>
            <tr
              v-for="(ord, i) in recentOrders"
              :key="ord.id"
              style="cursor: pointer;"
              @click="router.push({ path: '/orders', query: { order: ord.id } })"
            >
              <td class="cell-strong">#{{ ord.order_number }}</td>
              <td>
                <div style="display: inline-flex; align-items: center; gap: 10px;">
                  <span class="avatar-sm" :style="{ background: avatarColors[i % avatarColors.length] }">
                    {{ getInitials(ord.customer_name) }}
                  </span>
                  <span style="font-weight: 500; color: #334155;">{{ ord.customer_name }}</span>
                </div>
              </td>
              <td class="cell-muted">{{ formatDate(ord.created_at) }}</td>
              <td class="cell-strong">{{ formatMoney(ord.total) }}</td>
              <td>
                <span class="badge" :class="statusBadgeClass(ord.status)">
                  {{ ord.status }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

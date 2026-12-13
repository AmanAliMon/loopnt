<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ordersApi, customersApi, productsApi } from '@/api/services'
import { useToastStore } from '@/stores/toast'
import {
  ShoppingCart,
  Clock,
  RefreshCw,
  CheckCircle2,
  Search,
  Plus,
  Eye,
  Trash2,
  FileText,
  X
} from 'lucide-vue-next'

const route = useRoute()
const toast = useToastStore()

const loading = ref(true)
const stats = ref({ total_orders: 0, pending: 0, processing: 0, completed: 0, total_revenue: 0 })
const orders = ref([])
const pagination = ref({ page: 1, limit: 10, total: 0, total_pages: 1 })
const customers = ref([])
const products = ref([])

const searchQuery = ref('')
const statusFilter = ref('')

const showCreateModal = ref(false)
const createForm = ref({
  customer_id: '',
  status: 'pending',
  discount: 0,
  notes: '',
  items: [{ product_id: '', quantity: 1 }]
})

const showDetailModal = ref(false)
const selectedOrder = ref(null)
const invoiceData = ref(null)

const formatMoney = (v) => '$' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')

function statusBadge(status) {
  if (status === 'completed') return 'badge-success'
  if (status === 'processing') return 'badge-info'
  if (status === 'pending') return 'badge-warning'
  if (status === 'cancelled') return 'badge-danger'
  return 'badge-neutral'
}

const estimatedTotal = computed(() => {
  const sum = createForm.value.items.reduce((acc, row) => {
    const prod = products.value.find((p) => p.id === Number(row.product_id))
    return acc + (prod ? prod.price * Number(row.quantity || 0) : 0)
  }, 0)
  return Math.max(0, sum - Number(createForm.value.discount || 0))
})

async function loadMeta() {
  try {
    const [statRes, custRes, prodRes] = await Promise.all([
      ordersApi.statistics(),
      customersApi.list({ limit: 100 }),
      productsApi.list({ limit: 100 })
    ])
    stats.value = statRes.data || stats.value
    customers.value = custRes.data || []
    products.value = prodRes.data || []
  } catch (err) {
    toast.error(err.message)
  }
}

async function loadOrders(page = 1) {
  loading.value = true
  try {
    const res = await ordersApi.list({
      page,
      limit: pagination.value.limit,
      search: searchQuery.value || undefined,
      status: statusFilter.value || undefined
    })
    orders.value = res.data || []
    if (res.pagination) pagination.value = res.pagination
  } catch (err) {
    toast.error(err.message)
  } finally {
    loading.value = false
  }
}

function openCreateModal() {
  createForm.value = {
    customer_id: customers.value[0]?.id || '',
    status: 'pending',
    discount: 0,
    notes: '',
    items: [{ product_id: products.value[0]?.id || '', quantity: 1 }]
  }
  showCreateModal.value = true
}

function addOrderLine() {
  createForm.value.items.push({ product_id: products.value[0]?.id || '', quantity: 1 })
}

function removeOrderLine(index) {
  if (createForm.value.items.length > 1) {
    createForm.value.items.splice(index, 1)
  }
}

async function submitOrder() {
  try {
    const payload = {
      customer_id: Number(createForm.value.customer_id),
      status: createForm.value.status,
      discount: Number(createForm.value.discount || 0),
      notes: createForm.value.notes,
      items: createForm.value.items.map((i) => ({ product_id: Number(i.product_id), quantity: Number(i.quantity) }))
    }
    await ordersApi.create(payload)
    toast.success('Order created successfully')
    showCreateModal.value = false
    await Promise.all([loadMeta(), loadOrders(1)])
  } catch (err) {
    toast.error(err.message)
  }
}

async function openOrderDetail(ord) {
  selectedOrder.value = ord
  invoiceData.value = null
  showDetailModal.value = true
  try {
    const res = await ordersApi.get(ord.id)
    selectedOrder.value = res.data
  } catch (err) {
    toast.error(err.message)
  }
}

async function changeStatus(order, newStatus) {
  try {
    const res = await ordersApi.updateStatus(order.id, newStatus)
    selectedOrder.value = res.data
    toast.success(`Order updated to ${newStatus}`)
    await Promise.all([loadMeta(), loadOrders(pagination.value.page)])
  } catch (err) {
    toast.error(err.message)
  }
}

async function loadInvoice(order) {
  try {
    const res = await ordersApi.invoice(order.id)
    invoiceData.value = res.data
  } catch (err) {
    toast.error(err.message)
  }
}

async function cancelOrder(ord) {
  if (!confirm(`Cancel order #${ord.order_number}? Stock will be reversed if already deducted.`)) return
  try {
    await ordersApi.cancel(ord.id)
    toast.success('Order cancelled')
    await Promise.all([loadMeta(), loadOrders(pagination.value.page)])
  } catch (err) {
    toast.error(err.message)
  }
}

watch([searchQuery, statusFilter], () => loadOrders(1))

onMounted(async () => {
  await Promise.all([loadMeta(), loadOrders(1)])
  if (route.query.order) {
    const oid = Number(route.query.order)
    const found = orders.value.find((o) => o.id === oid) || { id: oid, order_number: String(oid) }
    openOrderDetail(found)
  }
})
</script>

<template>
  <div>
    <div class="kpi-grid-4">
      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Total Order</div>
            <div class="kpi-value">{{ stats.total_orders }}</div>
          </div>
          <div class="kpi-icon-box">
            <ShoppingCart :size="22" />
          </div>
        </div>
        <div class="kpi-trend">Revenue: {{ formatMoney(stats.total_revenue) }}</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Pending</div>
            <div class="kpi-value">{{ stats.pending }}</div>
          </div>
          <div class="kpi-icon-box warning">
            <Clock :size="22" />
          </div>
        </div>
        <div class="kpi-trend">Awaiting confirmation</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Processing</div>
            <div class="kpi-value">{{ stats.processing }}</div>
          </div>
          <div class="kpi-icon-box">
            <RefreshCw :size="22" />
          </div>
        </div>
        <div class="kpi-trend">Stock reserved & packing</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Completed</div>
            <div class="kpi-value">{{ stats.completed }}</div>
          </div>
          <div class="kpi-icon-box success">
            <CheckCircle2 :size="22" />
          </div>
        </div>
        <div class="kpi-trend up">Fulfilled orders</div>
      </div>
    </div>

    <div class="toolbar">
      <div class="toolbar-left">
        <div class="search-box">
          <Search :size="16" class="search-icon" />
          <input v-model="searchQuery" type="text" placeholder="Search Order ID or Customer..." />
        </div>
        <select v-model="statusFilter" class="filter-select">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div class="toolbar-right">
        <button type="button" class="btn btn-primary" @click="openCreateModal">
          <Plus :size="16" />
          Create Order
        </button>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title-lg">All ORDERS</h2>
        <span style="font-size: 12px; color: var(--text-muted);">{{ pagination.total }} orders</span>
      </div>

      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>ORDER ID</th>
              <th>USER</th>
              <th>ORDER DATE</th>
              <th>ITEM</th>
              <th>TOTAL AMOUNT</th>
              <th>PAYMENT</th>
              <th>ORDER STATUS</th>
              <th>ACTION</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!loading && orders.length === 0">
              <td colspan="8" class="empty-state">No orders found.</td>
            </tr>
            <tr v-for="ord in orders" :key="ord.id">
              <td class="cell-strong">#{{ ord.order_number }}</td>
              <td style="font-weight: 500; color: #334155;">{{ ord.customer_name }}</td>
              <td class="cell-muted">{{ formatDate(ord.created_at) }}</td>
              <td class="cell-strong">{{ ord.items?.reduce((s, i) => s + i.quantity, 0) || 0 }}</td>
              <td class="cell-strong">{{ formatMoney(ord.total) }}</td>
              <td>
                <span class="badge" :class="ord.payment_status === 'paid' ? 'badge-success' : 'badge-warning'">
                  {{ ord.payment_status || 'unpaid' }}
                </span>
              </td>
              <td>
                <span class="badge" :class="statusBadge(ord.status)">{{ ord.status }}</span>
              </td>
              <td>
                <div class="action-group">
                  <button type="button" class="icon-btn" title="View & Manage Order" @click="openOrderDetail(ord)">
                    <Eye :size="15" />
                  </button>
                  <button
                    type="button"
                    class="icon-btn danger"
                    title="Cancel Order"
                    :disabled="ord.status === 'cancelled'"
                    @click="cancelOrder(ord)"
                  >
                    <Trash2 :size="15" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pagination-bar" v-if="pagination.total_pages > 1">
        <span>Page {{ pagination.page }} of {{ pagination.total_pages }}</span>
        <div class="pagination-controls">
          <button type="button" class="btn btn-sm btn-secondary" :disabled="pagination.page <= 1" @click="loadOrders(pagination.page - 1)">
            Previous
          </button>
          <button type="button" class="btn btn-sm btn-secondary" :disabled="pagination.page >= pagination.total_pages" @click="loadOrders(pagination.page + 1)">
            Next
          </button>
        </div>
      </div>
    </div>

    <div v-if="showCreateModal" class="modal-backdrop" @click.self="showCreateModal = false">
      <div class="modal-card wide">
        <div class="modal-header">
          <h3 class="card-title">Create New Order</h3>
          <button type="button" class="icon-btn" @click="showCreateModal = false"><X :size="16" /></button>
        </div>
        <form @submit.prevent="submitOrder">
          <div class="modal-body" style="display: flex; flex-direction: column; gap: 16px;">
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Customer</label>
                <select v-model="createForm.customer_id" class="form-select" required>
                  <option v-for="c in customers" :key="c.id" :value="c.id">{{ c.name }} ({{ c.phone }})</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Initial Status</label>
                <select v-model="createForm.status" class="form-select">
                  <option value="pending">Pending</option>
                  <option value="processing">Processing (Deduct Stock)</option>
                  <option value="completed">Completed (Deduct Stock & Paid)</option>
                </select>
              </div>
            </div>

            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <label class="form-label">Order Items</label>
                <button type="button" class="btn btn-sm btn-secondary" @click="addOrderLine">
                  <Plus :size="14" /> Add Item
                </button>
              </div>
              <div
                v-for="(line, idx) in createForm.items"
                :key="idx"
                style="display: grid; grid-template-columns: 1fr 120px 40px; gap: 10px; margin-bottom: 8px; align-items: center;"
              >
                <select v-model="line.product_id" class="form-select" required>
                  <option v-for="p in products" :key="p.id" :value="p.id">
                    {{ p.name }} — {{ formatMoney(p.price) }} ({{ p.stock_quantity }} avail)
                  </option>
                </select>
                <input v-model.number="line.quantity" type="number" min="1" class="form-input" required />
                <button type="button" class="icon-btn danger" @click="removeOrderLine(idx)" :disabled="createForm.items.length === 1">
                  <Trash2 :size="14" />
                </button>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Discount ($)</label>
                <input v-model.number="createForm.discount" type="number" min="0" class="form-input" />
              </div>
              <div class="form-group">
                <label class="form-label">Notes</label>
                <input v-model="createForm.notes" class="form-input" placeholder="Delivery instructions..." />
              </div>
            </div>

            <div style="padding: 12px 16px; background: var(--bg-page); border-radius: 10px; display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 13px; color: var(--text-muted);">Estimated Total (Price Snapshot)</span>
              <span style="font-size: 18px; font-weight: 700; color: var(--text-primary);">{{ formatMoney(estimatedTotal) }}</span>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showCreateModal = false">Cancel</button>
            <button type="submit" class="btn btn-primary">Create Order</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showDetailModal && selectedOrder" class="modal-backdrop" @click.self="showDetailModal = false">
      <div class="modal-card wide">
        <div class="modal-header">
          <div>
            <h3 class="card-title">Order #{{ selectedOrder.order_number }}</h3>
            <div style="font-size: 12px; color: var(--text-muted);">Customer: {{ selectedOrder.customer_name }}</div>
          </div>
          <button type="button" class="icon-btn" @click="showDetailModal = false"><X :size="16" /></button>
        </div>
        <div class="modal-body" style="display: flex; flex-direction: column; gap: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
            <div style="display: flex; gap: 8px; align-items: center;">
              <span class="badge" :class="statusBadge(selectedOrder.status)">{{ selectedOrder.status }}</span>
              <span class="badge badge-neutral">{{ selectedOrder.payment_status }}</span>
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button
                v-if="selectedOrder.status === 'pending'"
                type="button"
                class="btn btn-sm btn-primary"
                @click="changeStatus(selectedOrder, 'processing')"
              >
                Confirm & Deduct Stock
              </button>
              <button
                v-if="selectedOrder.status === 'processing' || selectedOrder.status === 'pending'"
                type="button"
                class="btn btn-sm btn-primary"
                @click="changeStatus(selectedOrder, 'completed')"
              >
                Mark Completed
              </button>
              <button
                v-if="selectedOrder.status !== 'cancelled'"
                type="button"
                class="btn btn-sm btn-danger"
                @click="changeStatus(selectedOrder, 'cancelled')"
              >
                Cancel Order
              </button>
              <button type="button" class="btn btn-sm btn-secondary" @click="loadInvoice(selectedOrder)">
                <FileText :size="14" />
                Invoice
              </button>
            </div>
          </div>

          <div class="card" style="box-shadow: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>PRODUCT</th>
                  <th>QTY</th>
                  <th>UNIT PRICE</th>
                  <th>SUBTOTAL</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in selectedOrder.items" :key="item.id">
                  <td class="cell-strong">{{ item.product_name || 'Product #' + item.product_id }}</td>
                  <td>{{ item.quantity }}</td>
                  <td>{{ formatMoney(item.unit_price) }}</td>
                  <td class="cell-strong">{{ formatMoney(item.subtotal) }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div style="display: flex; justify-content: space-between; font-size: 14px; padding: 4px 8px;">
            <span class="cell-muted">Notes: {{ selectedOrder.notes || 'None' }}</span>
            <span class="cell-strong">Total: {{ formatMoney(selectedOrder.total) }}</span>
          </div>

          <div
            v-if="invoiceData"
            style="padding: 16px; border: 1px dashed var(--border-input); border-radius: 10px; background: var(--bg-page);"
          >
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
              <strong>{{ invoiceData.invoice_number }}</strong>
              <span style="font-size: 12px; color: var(--text-muted);">{{ formatDate(invoiceData.issued_at) }}</span>
            </div>
            <div style="font-size: 13px; color: var(--text-secondary);">
              <div>{{ invoiceData.business?.name }} — {{ invoiceData.business?.street_address }}</div>
              <div>Billed to: {{ invoiceData.customer?.name }} ({{ invoiceData.customer?.email }})</div>
              <div style="margin-top: 6px; font-weight: 600;">Amount Due / Paid: {{ formatMoney(invoiceData.order?.total) }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

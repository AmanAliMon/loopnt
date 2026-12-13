<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { productsApi, categoriesApi, inventoryApi, suppliersApi } from '@/api/services'
import { useToastStore } from '@/stores/toast'
import {
  Package,
  CheckCircle2,
  AlertTriangle,
  Search,
  Plus,
  Pencil,
  Trash2,
  ArrowUpDown,
  History,
  X
} from 'lucide-vue-next'

const route = useRoute()
const toast = useToastStore()

const activeTab = ref('products')
const loading = ref(true)
const summary = ref({ total_products: 0, in_stock: 0, low_stock: 0, out_of_stock: 0 })
const products = ref([])
const pagination = ref({ page: 1, limit: 10, total: 0, total_pages: 1 })
const categories = ref([])
const suppliers = ref([])
const transactions = ref([])

const searchQuery = ref('')
const statusFilter = ref('')
const categoryFilter = ref('')

const showProductModal = ref(false)
const editingProduct = ref(null)
const productForm = ref({
  name: '',
  sku: '',
  description: '',
  category_id: '',
  supplier_id: '',
  price: 0,
  cost_price: 0,
  initial_stock: 0,
  min_stock: 10,
  unit: 'piece'
})

const showStockModal = ref(false)
const stockForm = ref({
  type: 'stock_in',
  product_id: '',
  quantity: 1,
  new_stock: 0,
  reason: '',
  reference: ''
})

const showHistoryModal = ref(false)
const historyProduct = ref(null)
const historyItems = ref([])

const showCategoryModal = ref(false)
const categoryForm = ref({ name: '', description: '' })

const stockBadge = (prod) => {
  if (prod.stock_quantity <= 0) return { label: 'Out of Stock', cls: 'badge-danger' }
  if (prod.stock_quantity <= prod.min_stock) return { label: 'Low Stock', cls: 'badge-warning' }
  return { label: 'In Stock', cls: 'badge-success' }
}

const formatMoney = (v) => '$' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

async function loadMeta() {
  try {
    const [sumRes, catRes, supRes] = await Promise.all([
      inventoryApi.summary(),
      categoriesApi.list(),
      suppliersApi.list()
    ])
    summary.value = sumRes.data || summary.value
    categories.value = catRes.data || []
    suppliers.value = supRes.data || []
  } catch (err) {
    toast.error(err.message)
  }
}

async function loadProducts(page = 1) {
  loading.value = true
  try {
    const res = await productsApi.list({
      page,
      limit: pagination.value.limit,
      search: searchQuery.value || undefined,
      category_id: categoryFilter.value || undefined,
      stock_status: statusFilter.value || undefined
    })
    products.value = res.data || []
    if (res.pagination) pagination.value = res.pagination
  } catch (err) {
    toast.error(err.message)
  } finally {
    loading.value = false
  }
}

async function loadTransactions() {
  try {
    const res = await inventoryApi.transactions({ page: 1, limit: 50 })
    transactions.value = res.data || []
  } catch (err) {
    toast.error(err.message)
  }
}

function openCreateProduct() {
  editingProduct.value = null
  productForm.value = {
    name: '',
    sku: '',
    description: '',
    category_id: categories.value[0]?.id || '',
    supplier_id: suppliers.value[0]?.id || '',
    price: 0,
    cost_price: 0,
    initial_stock: 0,
    min_stock: 10,
    unit: 'piece'
  }
  showProductModal.value = true
}

function openEditProduct(p) {
  editingProduct.value = p
  productForm.value = {
    name: p.name,
    sku: p.sku,
    description: p.description || '',
    category_id: p.category_id || '',
    supplier_id: p.supplier_id || '',
    price: p.price,
    cost_price: p.cost_price || 0,
    initial_stock: p.stock_quantity,
    min_stock: p.min_stock,
    unit: p.unit || 'piece'
  }
  showProductModal.value = true
}

async function saveProduct() {
  try {
    if (editingProduct.value) {
      await productsApi.replace(editingProduct.value.id, {
        name: productForm.value.name,
        sku: productForm.value.sku,
        description: productForm.value.description,
        category_id: Number(productForm.value.category_id) || null,
        supplier_id: Number(productForm.value.supplier_id) || null,
        price: Number(productForm.value.price),
        cost_price: Number(productForm.value.cost_price),
        min_stock: Number(productForm.value.min_stock),
        unit: productForm.value.unit
      })
      toast.success('Product updated successfully')
    } else {
      await productsApi.create({
        ...productForm.value,
        category_id: Number(productForm.value.category_id) || null,
        supplier_id: Number(productForm.value.supplier_id) || null,
        price: Number(productForm.value.price),
        cost_price: Number(productForm.value.cost_price),
        initial_stock: Number(productForm.value.initial_stock),
        min_stock: Number(productForm.value.min_stock)
      })
      toast.success('Product added successfully')
    }
    showProductModal.value = false
    await Promise.all([loadMeta(), loadProducts(pagination.value.page)])
  } catch (err) {
    toast.error(err.message)
  }
}

async function deleteProduct(p) {
  if (!confirm(`Delete product "${p.name}"?`)) return
  try {
    await productsApi.remove(p.id)
    toast.success('Product deleted')
    await Promise.all([loadMeta(), loadProducts(pagination.value.page)])
  } catch (err) {
    toast.error(err.message)
  }
}

function openStockModal(prod = null, type = 'stock_in') {
  const target = prod || products.value[0]
  stockForm.value = {
    type,
    product_id: target?.id || '',
    quantity: 10,
    new_stock: target?.stock_quantity ?? 0,
    reason: type === 'stock_in' ? 'New supplier shipment' : type === 'stock_out' ? 'Damaged or manual dispatch' : 'Audit count correction',
    reference: ''
  }
  showStockModal.value = true
}

async function submitStockMovement() {
  try {
    const pid = Number(stockForm.value.product_id)
    if (stockForm.value.type === 'stock_in') {
      await inventoryApi.stockIn({
        product_id: pid,
        quantity: Number(stockForm.value.quantity),
        reason: stockForm.value.reason,
        reference: stockForm.value.reference || undefined
      })
      toast.success('Stock added')
    } else if (stockForm.value.type === 'stock_out') {
      await inventoryApi.stockOut({
        product_id: pid,
        quantity: Number(stockForm.value.quantity),
        reason: stockForm.value.reason,
        reference: stockForm.value.reference || undefined
      })
      toast.success('Stock removed')
    } else {
      await inventoryApi.adjust({
        product_id: pid,
        new_stock: Number(stockForm.value.new_stock),
        reason: stockForm.value.reason,
        reference: stockForm.value.reference || undefined
      })
      toast.success('Stock adjusted')
    }
    showStockModal.value = false
    await Promise.all([loadMeta(), loadProducts(pagination.value.page), loadTransactions()])
  } catch (err) {
    toast.error(err.message)
  }
}

async function viewHistory(p) {
  historyProduct.value = p
  showHistoryModal.value = true
  try {
    const res = await productsApi.history(p.id)
    historyItems.value = res.data || []
  } catch (err) {
    toast.error(err.message)
  }
}

async function createCategory() {
  try {
    await categoriesApi.create(categoryForm.value)
    toast.success('Category created')
    categoryForm.value = { name: '', description: '' }
    showCategoryModal.value = false
    await loadMeta()
  } catch (err) {
    toast.error(err.message)
  }
}

async function deleteCategory(c) {
  if (!confirm(`Delete category "${c.name}"?`)) return
  try {
    await categoriesApi.remove(c.id)
    toast.success('Category deleted')
    await loadMeta()
  } catch (err) {
    toast.error(err.message)
  }
}

watch([searchQuery, statusFilter, categoryFilter], () => {
  loadProducts(1)
})

onMounted(async () => {
  if (route.query.filter) statusFilter.value = String(route.query.filter)
  await Promise.all([loadMeta(), loadProducts(1), loadTransactions()])
  if (route.query.restock) {
    const pid = Number(route.query.restock)
    const prod = products.value.find((p) => p.id === pid)
    openStockModal(prod || { id: pid }, 'stock_in')
  }
})

const selectedStockProduct = computed(() => products.value.find((p) => p.id === Number(stockForm.value.product_id)))
</script>

<template>
  <div>
    <div class="kpi-grid-3">
      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Total Products</div>
            <div class="kpi-value">{{ summary.total_products }}</div>
          </div>
          <div class="kpi-icon-box">
            <Package :size="22" />
          </div>
        </div>
        <div class="kpi-trend">Across {{ categories.length }} categories</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">In Stock</div>
            <div class="kpi-value">{{ summary.in_stock }}</div>
          </div>
          <div class="kpi-icon-box success">
            <CheckCircle2 :size="22" />
          </div>
        </div>
        <div class="kpi-trend up">Healthy inventory levels</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Low Stock</div>
            <div class="kpi-value">{{ summary.low_stock }}</div>
          </div>
          <div class="kpi-icon-box warning">
            <AlertTriangle :size="22" />
          </div>
        </div>
        <div class="kpi-trend warn">{{ summary.out_of_stock }} out of stock</div>
      </div>
    </div>

    <div class="tabs-bar">
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'products' }" @click="activeTab = 'products'">
        All Products
      </button>
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'transactions' }" @click="activeTab = 'transactions'; loadTransactions()">
        Stock Transactions
      </button>
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'categories' }" @click="activeTab = 'categories'">
        Categories
      </button>
    </div>

    <template v-if="activeTab === 'products'">
      <div class="toolbar">
        <div class="toolbar-left">
          <div class="search-box">
            <Search :size="16" class="search-icon" />
            <input v-model="searchQuery" type="text" placeholder="Search Product or SKU..." />
          </div>
          <select v-model="statusFilter" class="filter-select">
            <option value="">All Status</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
          <select v-model="categoryFilter" class="filter-select">
            <option value="">All Categories</option>
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>

        <div class="toolbar-right">
          <button type="button" class="btn btn-secondary" @click="openStockModal(null, 'stock_in')">
            <ArrowUpDown :size="16" />
            Stock In / Out
          </button>
          <button type="button" class="btn btn-primary" @click="openCreateProduct">
            <Plus :size="16" />
            Add Product
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title-lg">All Products</h2>
          <span style="font-size: 12px; color: var(--text-muted);">{{ pagination.total }} items</span>
        </div>

        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>PRODUCT NAME</th>
                <th>CATEGORY</th>
                <th>PRICE</th>
                <th>STOCK</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!loading && products.length === 0">
                <td colspan="6" class="empty-state">No products match your filters.</td>
              </tr>
              <tr v-for="p in products" :key="p.id">
                <td>
                  <div class="cell-strong">{{ p.name }}</div>
                  <div style="font-size: 11px; color: var(--text-subtle);">SKU: {{ p.sku }}</div>
                </td>
                <td>{{ p.category_name }}</td>
                <td class="cell-strong">{{ formatMoney(p.price) }}</td>
                <td class="cell-strong">{{ p.stock_quantity }} {{ p.unit }}</td>
                <td>
                  <span class="badge" :class="stockBadge(p).cls">{{ stockBadge(p).label }}</span>
                </td>
                <td>
                  <div class="action-group">
                    <button type="button" class="icon-btn" title="Adjust Stock" @click="openStockModal(p, 'stock_in')">
                      <ArrowUpDown :size="15" />
                    </button>
                    <button type="button" class="icon-btn" title="Stock History" @click="viewHistory(p)">
                      <History :size="15" />
                    </button>
                    <button type="button" class="icon-btn" title="Edit Product" @click="openEditProduct(p)">
                      <Pencil :size="15" />
                    </button>
                    <button type="button" class="icon-btn danger" title="Delete Product" @click="deleteProduct(p)">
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
            <button
              type="button"
              class="btn btn-sm btn-secondary"
              :disabled="pagination.page <= 1"
              @click="loadProducts(pagination.page - 1)"
            >
              Previous
            </button>
            <button
              type="button"
              class="btn btn-sm btn-secondary"
              :disabled="pagination.page >= pagination.total_pages"
              @click="loadProducts(pagination.page + 1)"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </template>

    <template v-else-if="activeTab === 'transactions'">
      <div class="toolbar">
        <div class="toolbar-left">
          <h2 class="card-title-lg">Stock Transaction Ledger</h2>
        </div>
        <div class="toolbar-right">
          <button type="button" class="btn btn-primary" @click="openStockModal(null, 'stock_in')">
            <Plus :size="16" />
            Record Movement
          </button>
        </div>
      </div>

      <div class="card">
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>PRODUCT</th>
                <th>TYPE</th>
                <th>QTY</th>
                <th>PREVIOUS</th>
                <th>NEW STOCK</th>
                <th>REASON</th>
                <th>REFERENCE</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="tx in transactions" :key="tx.id">
                <td class="cell-strong">#{{ tx.id }}</td>
                <td class="cell-strong">{{ tx.product_name }}</td>
                <td>
                  <span
                    class="badge"
                    :class="tx.transaction_type === 'stock_in' ? 'badge-success' : tx.transaction_type === 'stock_out' ? 'badge-danger' : 'badge-info'"
                  >
                    {{ tx.transaction_type.replace('_', ' ') }}
                  </span>
                </td>
                <td class="cell-strong">{{ tx.quantity }}</td>
                <td>{{ tx.previous_stock }}</td>
                <td class="cell-strong">{{ tx.new_stock }}</td>
                <td class="cell-muted">{{ tx.reason }}</td>
                <td class="cell-muted">{{ tx.reference }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <template v-else>
      <div class="toolbar">
        <div class="toolbar-left">
          <h2 class="card-title-lg">Product Categories</h2>
        </div>
        <div class="toolbar-right">
          <button type="button" class="btn btn-primary" @click="showCategoryModal = true">
            <Plus :size="16" />
            Add Category
          </button>
        </div>
      </div>

      <div class="card">
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>NAME</th>
                <th>DESCRIPTION</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in categories" :key="c.id">
                <td class="cell-strong">#{{ c.id }}</td>
                <td class="cell-strong">{{ c.name }}</td>
                <td class="cell-muted">{{ c.description }}</td>
                <td>
                  <button type="button" class="icon-btn danger" @click="deleteCategory(c)">
                    <Trash2 :size="15" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <div v-if="showProductModal" class="modal-backdrop" @click.self="showProductModal = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="card-title">{{ editingProduct ? 'Edit Product' : 'Add Product' }}</h3>
          <button type="button" class="icon-btn" @click="showProductModal = false"><X :size="16" /></button>
        </div>
        <form @submit.prevent="saveProduct">
          <div class="modal-body" style="display: flex; flex-direction: column; gap: 14px;">
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Product Name</label>
                <input v-model="productForm.name" class="form-input" required />
              </div>
              <div class="form-group">
                <label class="form-label">SKU</label>
                <input v-model="productForm.sku" class="form-input" required />
              </div>
            </div>
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Category</label>
                <select v-model="productForm.category_id" class="form-select">
                  <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Supplier</label>
                <select v-model="productForm.supplier_id" class="form-select">
                  <option value="">None</option>
                  <option v-for="s in suppliers" :key="s.id" :value="s.id">{{ s.name }}</option>
                </select>
              </div>
            </div>
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Selling Price ($)</label>
                <input v-model.number="productForm.price" type="number" min="0" step="0.01" class="form-input" required />
              </div>
              <div class="form-group">
                <label class="form-label">Cost Price ($)</label>
                <input v-model.number="productForm.cost_price" type="number" min="0" step="0.01" class="form-input" />
              </div>
            </div>
            <div class="form-grid-2">
              <div class="form-group" v-if="!editingProduct">
                <label class="form-label">Initial Stock</label>
                <input v-model.number="productForm.initial_stock" type="number" min="0" class="form-input" required />
              </div>
              <div class="form-group">
                <label class="form-label">Minimum Stock Alert</label>
                <input v-model.number="productForm.min_stock" type="number" min="0" class="form-input" required />
              </div>
              <div class="form-group">
                <label class="form-label">Unit</label>
                <input v-model="productForm.unit" class="form-input" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Description</label>
              <textarea v-model="productForm.description" class="form-textarea"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showProductModal = false">Cancel</button>
            <button type="submit" class="btn btn-primary">{{ editingProduct ? 'Save Changes' : 'Create Product' }}</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showStockModal" class="modal-backdrop" @click.self="showStockModal = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="card-title">Inventory Stock Movement</h3>
          <button type="button" class="icon-btn" @click="showStockModal = false"><X :size="16" /></button>
        </div>
        <form @submit.prevent="submitStockMovement">
          <div class="modal-body" style="display: flex; flex-direction: column; gap: 14px;">
            <div class="form-group">
              <label class="form-label">Operation Type</label>
              <select v-model="stockForm.type" class="form-select">
                <option value="stock_in">Stock In (+ Add)</option>
                <option value="stock_out">Stock Out (- Remove)</option>
                <option value="adjust">Stock Adjustment (Set Exact)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Product</label>
              <select v-model="stockForm.product_id" class="form-select" required>
                <option v-for="p in products" :key="p.id" :value="p.id">
                  {{ p.name }} (Current: {{ p.stock_quantity }})
                </option>
              </select>
            </div>
            <div v-if="stockForm.type === 'adjust'" class="form-group">
              <label class="form-label">New Stock Quantity (Current: {{ selectedStockProduct?.stock_quantity ?? 0 }})</label>
              <input v-model.number="stockForm.new_stock" type="number" min="0" class="form-input" required />
            </div>
            <div v-else class="form-group">
              <label class="form-label">Quantity</label>
              <input v-model.number="stockForm.quantity" type="number" min="1" class="form-input" required />
            </div>
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Reason</label>
                <input v-model="stockForm.reason" class="form-input" required />
              </div>
              <div class="form-group">
                <label class="form-label">Reference (PO / ADJ)</label>
                <input v-model="stockForm.reference" class="form-input" placeholder="e.g. PO-1001" />
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showStockModal = false">Cancel</button>
            <button type="submit" class="btn btn-primary">Confirm Stock Update</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showHistoryModal" class="modal-backdrop" @click.self="showHistoryModal = false">
      <div class="modal-card wide">
        <div class="modal-header">
          <h3 class="card-title">Stock History — {{ historyProduct?.name }}</h3>
          <button type="button" class="icon-btn" @click="showHistoryModal = false"><X :size="16" /></button>
        </div>
        <div class="modal-body" style="padding: 0;">
          <table class="data-table">
            <thead>
              <tr>
                <th>TYPE</th>
                <th>QTY</th>
                <th>PREV</th>
                <th>NEW</th>
                <th>REASON</th>
                <th>REF</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="historyItems.length === 0">
                <td colspan="6" class="empty-state">No stock history recorded yet.</td>
              </tr>
              <tr v-for="h in historyItems" :key="h.id">
                <td class="cell-strong">{{ h.transaction_type }}</td>
                <td>{{ h.quantity }}</td>
                <td>{{ h.previous_stock }}</td>
                <td class="cell-strong">{{ h.new_stock }}</td>
                <td class="cell-muted">{{ h.reason }}</td>
                <td class="cell-muted">{{ h.reference }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div v-if="showCategoryModal" class="modal-backdrop" @click.self="showCategoryModal = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="card-title">Create Category</h3>
          <button type="button" class="icon-btn" @click="showCategoryModal = false"><X :size="16" /></button>
        </div>
        <form @submit.prevent="createCategory">
          <div class="modal-body" style="display: flex; flex-direction: column; gap: 14px;">
            <div class="form-group">
              <label class="form-label">Category Name</label>
              <input v-model="categoryForm.name" class="form-input" required />
            </div>
            <div class="form-group">
              <label class="form-label">Description</label>
              <textarea v-model="categoryForm.description" class="form-textarea"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showCategoryModal = false">Cancel</button>
            <button type="submit" class="btn btn-primary">Create Category</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

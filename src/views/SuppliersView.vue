<script setup>
import { ref, onMounted, watch } from 'vue'
import { suppliersApi } from '@/api/services'
import { useToastStore } from '@/stores/toast'
import { Search, Plus, Eye, Pencil, Trash2, Truck, X } from 'lucide-vue-next'

const toast = useToastStore()

const suppliers = ref([])
const searchQuery = ref('')
const showFormModal = ref(false)
const editingSupplier = ref(null)
const form = ref({ name: '', email: '', phone: '', address: '', contact_person: '' })

const showDetailModal = ref(false)
const selectedSupplier = ref(null)
const supplierProducts = ref([])
const supplierTransactions = ref([])

async function loadSuppliers() {
  try {
    const res = await suppliersApi.list({ search: searchQuery.value || undefined })
    suppliers.value = res.data || []
  } catch (err) {
    toast.error(err.message)
  }
}

function openCreate() {
  editingSupplier.value = null
  form.value = { name: '', email: '', phone: '', address: '', contact_person: '' }
  showFormModal.value = true
}

function openEdit(s) {
  editingSupplier.value = s
  form.value = {
    name: s.name,
    email: s.email || '',
    phone: s.phone || '',
    address: s.address || '',
    contact_person: s.contact_person || ''
  }
  showFormModal.value = true
}

async function saveSupplier() {
  try {
    if (editingSupplier.value) {
      await suppliersApi.update(editingSupplier.value.id, form.value)
      toast.success('Supplier updated')
    } else {
      await suppliersApi.create(form.value)
      toast.success('Supplier added')
    }
    showFormModal.value = false
    await loadSuppliers()
  } catch (err) {
    toast.error(err.message)
  }
}

async function deleteSupplier(s) {
  if (!confirm(`Delete supplier "${s.name}"?`)) return
  try {
    await suppliersApi.remove(s.id)
    toast.success('Supplier deleted')
    await loadSuppliers()
  } catch (err) {
    toast.error(err.message)
  }
}

async function openDetail(s) {
  selectedSupplier.value = s
  showDetailModal.value = true
  try {
    const [pRes, tRes] = await Promise.all([suppliersApi.products(s.id), suppliersApi.transactions(s.id)])
    supplierProducts.value = pRes.data || []
    supplierTransactions.value = tRes.data || []
  } catch (err) {
    toast.error(err.message)
  }
}

watch(searchQuery, loadSuppliers)
onMounted(loadSuppliers)
</script>

<template>
  <div>
    <div class="kpi-grid-3">
      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Active Suppliers</div>
            <div class="kpi-value">{{ suppliers.length }}</div>
          </div>
          <div class="kpi-icon-box"><Truck :size="22" /></div>
        </div>
        <div class="kpi-trend">Verified procurement vendors</div>
      </div>
    </div>

    <div class="toolbar">
      <div class="toolbar-left">
        <div class="search-box">
          <Search :size="16" class="search-icon" />
          <input v-model="searchQuery" type="text" placeholder="Search Supplier or contact..." />
        </div>
      </div>
      <div class="toolbar-right">
        <button type="button" class="btn btn-primary" @click="openCreate">
          <Plus :size="16" /> Add Supplier
        </button>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title-lg">All Suppliers</h2>
      </div>
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>SUPPLIER</th>
              <th>CONTACT PERSON</th>
              <th>EMAIL</th>
              <th>PHONE</th>
              <th>ADDRESS</th>
              <th>ACTION</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="suppliers.length === 0">
              <td colspan="6" class="empty-state">No suppliers found.</td>
            </tr>
            <tr v-for="s in suppliers" :key="s.id">
              <td class="cell-strong">{{ s.name }}</td>
              <td>{{ s.contact_person }}</td>
              <td class="cell-muted">{{ s.email }}</td>
              <td>{{ s.phone }}</td>
              <td class="cell-muted">{{ s.address }}</td>
              <td>
                <div class="action-group">
                  <button type="button" class="icon-btn" title="Products & Transactions" @click="openDetail(s)">
                    <Eye :size="15" />
                  </button>
                  <button type="button" class="icon-btn" title="Edit" @click="openEdit(s)">
                    <Pencil :size="15" />
                  </button>
                  <button type="button" class="icon-btn danger" title="Delete" @click="deleteSupplier(s)">
                    <Trash2 :size="15" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="showFormModal" class="modal-backdrop" @click.self="showFormModal = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="card-title">{{ editingSupplier ? 'Edit Supplier' : 'Add Supplier' }}</h3>
          <button type="button" class="icon-btn" @click="showFormModal = false"><X :size="16" /></button>
        </div>
        <form @submit.prevent="saveSupplier">
          <div class="modal-body" style="display: flex; flex-direction: column; gap: 14px;">
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Supplier Name</label>
                <input v-model="form.name" class="form-input" required />
              </div>
              <div class="form-group">
                <label class="form-label">Contact Person</label>
                <input v-model="form.contact_person" class="form-input" />
              </div>
            </div>
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Email</label>
                <input v-model="form.email" type="email" class="form-input" />
              </div>
              <div class="form-group">
                <label class="form-label">Phone</label>
                <input v-model="form.phone" class="form-input" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Address</label>
              <textarea v-model="form.address" class="form-textarea"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showFormModal = false">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Supplier</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showDetailModal && selectedSupplier" class="modal-backdrop" @click.self="showDetailModal = false">
      <div class="modal-card wide">
        <div class="modal-header">
          <h3 class="card-title">{{ selectedSupplier.name }} — Supply Overview</h3>
          <button type="button" class="icon-btn" @click="showDetailModal = false"><X :size="16" /></button>
        </div>
        <div class="modal-body" style="display: flex; flex-direction: column; gap: 18px;">
          <div>
            <h4 class="card-title" style="margin-bottom: 10px;">Supplied Products ({{ supplierProducts.length }})</h4>
            <table class="data-table">
              <thead>
                <tr>
                  <th>PRODUCT</th>
                  <th>SKU</th>
                  <th>STOCK</th>
                  <th>PRICE</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="supplierProducts.length === 0">
                  <td colspan="4" class="empty-state">No products linked.</td>
                </tr>
                <tr v-for="p in supplierProducts" :key="p.id">
                  <td class="cell-strong">{{ p.name }}</td>
                  <td class="cell-muted">{{ p.sku }}</td>
                  <td>{{ p.stock_quantity }}</td>
                  <td class="cell-strong">${{ p.price }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div>
            <h4 class="card-title" style="margin-bottom: 10px;">Recent Transactions ({{ supplierTransactions.length }})</h4>
            <table class="data-table">
              <thead>
                <tr>
                  <th>PRODUCT</th>
                  <th>TYPE</th>
                  <th>QTY</th>
                  <th>REFERENCE</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="supplierTransactions.length === 0">
                  <td colspan="4" class="empty-state">No transactions linked.</td>
                </tr>
                <tr v-for="tx in supplierTransactions" :key="tx.id">
                  <td class="cell-strong">{{ tx.product_name }}</td>
                  <td>{{ tx.transaction_type }}</td>
                  <td>{{ tx.quantity }}</td>
                  <td class="cell-muted">{{ tx.reference }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

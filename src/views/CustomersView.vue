<script setup>
import { ref, onMounted, watch } from 'vue'
import { customersApi } from '@/api/services'
import { useToastStore } from '@/stores/toast'
import { Search, Plus, Eye, Pencil, Trash2, Users, X } from 'lucide-vue-next'

const toast = useToastStore()

const loading = ref(true)
const customers = ref([])
const pagination = ref({ page: 1, limit: 10, total: 0, total_pages: 1 })
const searchQuery = ref('')

const showFormModal = ref(false)
const editingCustomer = ref(null)
const form = ref({ name: '', email: '', phone: '', address: '' })

const showHistoryModal = ref(false)
const selectedCustomer = ref(null)
const customerOrders = ref([])
const customerAppointments = ref([])
const customerHistory = ref([])

async function loadCustomers(page = 1) {
  loading.value = true
  try {
    const res = await customersApi.list({
      page,
      limit: pagination.value.limit,
      search: searchQuery.value || undefined
    })
    customers.value = res.data || []
    if (res.pagination) pagination.value = res.pagination
  } catch (err) {
    toast.error(err.message)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingCustomer.value = null
  form.value = { name: '', email: '', phone: '', address: '' }
  showFormModal.value = true
}

function openEdit(c) {
  editingCustomer.value = c
  form.value = { name: c.name, email: c.email || '', phone: c.phone || '', address: c.address || '' }
  showFormModal.value = true
}

async function saveCustomer() {
  try {
    if (editingCustomer.value) {
      await customersApi.replace(editingCustomer.value.id, form.value)
      toast.success('Customer updated')
    } else {
      await customersApi.create(form.value)
      toast.success('Customer registered')
    }
    showFormModal.value = false
    await loadCustomers(pagination.value.page)
  } catch (err) {
    toast.error(err.message)
  }
}

async function deleteCustomer(c) {
  if (!confirm(`Delete customer "${c.name}"?`)) return
  try {
    await customersApi.remove(c.id)
    toast.success('Customer deleted')
    await loadCustomers(pagination.value.page)
  } catch (err) {
    toast.error(err.message)
  }
}

async function openHistory(c) {
  selectedCustomer.value = c
  showHistoryModal.value = true
  try {
    const [oRes, aRes, hRes] = await Promise.all([
      customersApi.orders(c.id),
      customersApi.appointments(c.id),
      customersApi.history(c.id)
    ])
    customerOrders.value = oRes.data || []
    customerAppointments.value = aRes.data || []
    customerHistory.value = hRes.data || []
  } catch (err) {
    toast.error(err.message)
  }
}

watch(searchQuery, () => loadCustomers(1))
onMounted(() => loadCustomers(1))
</script>

<template>
  <div>
    <div class="kpi-grid-3">
      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Total Customers</div>
            <div class="kpi-value">{{ pagination.total }}</div>
          </div>
          <div class="kpi-icon-box"><Users :size="22" /></div>
        </div>
        <div class="kpi-trend">Registered CRM profiles</div>
      </div>
    </div>

    <div class="toolbar">
      <div class="toolbar-left">
        <div class="search-box">
          <Search :size="16" class="search-icon" />
          <input v-model="searchQuery" type="text" placeholder="Search Customer, email or phone..." />
        </div>
      </div>
      <div class="toolbar-right">
        <button type="button" class="btn btn-primary" @click="openCreate">
          <Plus :size="16" /> Register Customer
        </button>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title-lg">All Customers</h2>
      </div>

      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>NAME</th>
              <th>EMAIL</th>
              <th>PHONE</th>
              <th>ADDRESS</th>
              <th>ACTION</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!loading && customers.length === 0">
              <td colspan="6" class="empty-state">No customers found.</td>
            </tr>
            <tr v-for="c in customers" :key="c.id">
              <td class="cell-strong">#{{ c.id }}</td>
              <td class="cell-strong">{{ c.name }}</td>
              <td class="cell-muted">{{ c.email || '—' }}</td>
              <td>{{ c.phone }}</td>
              <td class="cell-muted">{{ c.address || '—' }}</td>
              <td>
                <div class="action-group">
                  <button type="button" class="icon-btn" title="Activity History" @click="openHistory(c)">
                    <Eye :size="15" />
                  </button>
                  <button type="button" class="icon-btn" title="Edit" @click="openEdit(c)">
                    <Pencil :size="15" />
                  </button>
                  <button type="button" class="icon-btn danger" title="Delete" @click="deleteCustomer(c)">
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
          <h3 class="card-title">{{ editingCustomer ? 'Edit Customer' : 'Register Customer' }}</h3>
          <button type="button" class="icon-btn" @click="showFormModal = false"><X :size="16" /></button>
        </div>
        <form @submit.prevent="saveCustomer">
          <div class="modal-body" style="display: flex; flex-direction: column; gap: 14px;">
            <div class="form-group">
              <label class="form-label">Full Name</label>
              <input v-model="form.name" class="form-input" required />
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
            <button type="submit" class="btn btn-primary">{{ editingCustomer ? 'Update' : 'Register' }}</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showHistoryModal && selectedCustomer" class="modal-backdrop" @click.self="showHistoryModal = false">
      <div class="modal-card wide">
        <div class="modal-header">
          <div>
            <h3 class="card-title">{{ selectedCustomer.name }} — Customer Profile</h3>
            <div style="font-size: 12px; color: var(--text-muted);">{{ selectedCustomer.phone }} · {{ selectedCustomer.email }}</div>
          </div>
          <button type="button" class="icon-btn" @click="showHistoryModal = false"><X :size="16" /></button>
        </div>
        <div class="modal-body" style="display: flex; flex-direction: column; gap: 16px;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
            <div style="padding: 12px 16px; background: var(--bg-page); border-radius: 10px;">
              <div style="font-size: 12px; color: var(--text-muted);">Orders</div>
              <div style="font-size: 20px; font-weight: 700;">{{ customerOrders.length }}</div>
            </div>
            <div style="padding: 12px 16px; background: var(--bg-page); border-radius: 10px;">
              <div style="font-size: 12px; color: var(--text-muted);">Appointments</div>
              <div style="font-size: 20px; font-weight: 700;">{{ customerAppointments.length }}</div>
            </div>
          </div>

          <div class="card" style="box-shadow: none;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>TYPE</th>
                  <th>TITLE</th>
                  <th>STATUS</th>
                  <th>DATE</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="customerHistory.length === 0">
                  <td colspan="4" class="empty-state">No recorded activity yet.</td>
                </tr>
                <tr v-for="h in customerHistory" :key="h.type + '-' + h.id">
                  <td class="cell-strong" style="text-transform: capitalize;">{{ h.type }}</td>
                  <td>{{ h.title }}</td>
                  <td><span class="badge badge-info">{{ h.status }}</span></td>
                  <td class="cell-muted">{{ new Date(h.date).toLocaleString() }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

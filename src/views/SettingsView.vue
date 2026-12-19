<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { aiApi, authApi, usersApi, rolesApi } from '@/api/services'
import { apiConfig } from '@/api/client'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { Upload, Building2, Plus, Trash2, Shield, X } from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToastStore()

const activeTab = ref('business')
const saving = ref(false)

const businessForm = ref({
  name: '',
  business_type: '',
  email: '',
  website: '',
  phone: '',
  street_address: '',
  city: '',
  country: '',
  postal_code: '',
  logo_url: ''
})

const users = ref([])
const roles = ref([])
const showUserModal = ref(false)
const userForm = ref({ name: '', email: '', password: '', role_id: 3 })

const passwordForm = ref({ current_password: '', new_password: '', confirm_password: '' })

const apiBaseUrl = ref(apiConfig.getBaseUrl())

function switchTab(tab) {
  activeTab.value = tab
  router.replace({ path: '/settings', query: { tab } })
}

async function loadBusiness() {
  try {
    const res = await aiApi.businessInfo()
    businessForm.value = { ...businessForm.value, ...(res.data || {}) }
  } catch (err) {
    toast.error(err.message)
  }
}

async function saveBusiness() {
  saving.value = true
  try {
    await aiApi.updateBusinessInfo(businessForm.value)
    toast.success('Business profile saved')
  } catch (err) {
    toast.error(err.message)
  } finally {
    saving.value = false
  }
}

function handleLogoUpload(e) {
  const file = e.target.files?.[0]
  if (!file) return
  if (file.size > 2 * 1024 * 1024) {
    toast.error('Logo must be under 2 MB')
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    businessForm.value.logo_url = String(reader.result)
  }
  reader.readAsDataURL(file)
}

async function loadUsersAndRoles() {
  try {
    const [uRes, rRes] = await Promise.all([usersApi.list(), rolesApi.list()])
    users.value = uRes.data || []
    roles.value = rRes.data || []
  } catch (err) {
    toast.error(err.message)
  }
}

async function createUser() {
  try {
    await usersApi.create(userForm.value)
    toast.success('User created')
    showUserModal.value = false
    userForm.value = { name: '', email: '', password: '', role_id: roles.value[2]?.id || 3 }
    await loadUsersAndRoles()
  } catch (err) {
    toast.error(err.message)
  }
}

async function changeUserRole(user, roleId) {
  try {
    await usersApi.assignRoles(user.id, { role_id: Number(roleId) })
    toast.success('Role updated')
    await loadUsersAndRoles()
  } catch (err) {
    toast.error(err.message)
  }
}

async function deleteUser(user) {
  if (!confirm(`Remove user ${user.name}?`)) return
  try {
    await usersApi.remove(user.id)
    toast.success('User removed')
    await loadUsersAndRoles()
  } catch (err) {
    toast.error(err.message)
  }
}

async function updatePassword() {
  if (passwordForm.value.new_password !== passwordForm.value.confirm_password) {
    toast.error('New passwords do not match')
    return
  }
  try {
    await authApi.changePassword({
      current_password: passwordForm.value.current_password,
      new_password: passwordForm.value.new_password
    })
    toast.success('Password changed successfully')
    passwordForm.value = { current_password: '', new_password: '', confirm_password: '' }
  } catch (err) {
    toast.error(err.message)
  }
}

function saveApiSettings() {
  apiConfig.setBaseUrl(apiBaseUrl.value.trim() || 'http://localhost:5000/api/v1')
  toast.success('API Base URL saved')
}

watch(
  () => route.query.tab,
  (val) => {
    if (val) activeTab.value = String(val)
  },
  { immediate: true }
)

onMounted(() => {
  loadBusiness()
  loadUsersAndRoles()
})
</script>

<template>
  <div>
    <div class="tabs-bar">
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'business' }" @click="switchTab('business')">
        Business Profile
      </button>
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'users' }" @click="switchTab('users')">
        Users & Roles
      </button>
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'security' }" @click="switchTab('security')">
        Account & Security
      </button>
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'api' }" @click="switchTab('api')">
        API Connection
      </button>
    </div>

    <form v-if="activeTab === 'business'" @submit.prevent="saveBusiness" style="display: flex; flex-direction: column; gap: 24px;">
      <div class="card card-padded" style="border-radius: 16px;">
        <div style="margin-bottom: 22px;">
          <h2 class="card-title-lg">Business Profile</h2>
          <p class="card-subtitle" style="font-size: 13px;">
            This information appears on invoices and customer communication.
          </p>
        </div>

        <div style="display: flex; align-items: center; gap: 24px; margin-bottom: 26px; flex-wrap: wrap;">
          <div
            style="width: 100px; height: 100px; border-radius: 18px; background: #2563eb; display: flex; align-items: center; justify-content: center; overflow: hidden; flex-shrink: 0;"
          >
            <img v-if="businessForm.logo_url" :src="businessForm.logo_url" alt="Business Logo" style="width: 100%; height: 100%; object-fit: cover;" />
            <Building2 v-else :size="44" color="#ffffff" />
          </div>

          <div>
            <label
              style="display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff; font-size: 14px; font-weight: 600; color: #334155; cursor: pointer;"
            >
              <Upload :size="18" />
              Upload Logo
              <input type="file" accept="image/png,image/jpeg" style="display: none;" @change="handleLogoUpload" />
            </label>
            <div style="font-size: 12px; color: #94a3b8; margin-top: 8px;">
              PNG or JPG, at least 400 × 400 px. Max size 2 MB.
            </div>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Name</label>
            <input v-model="businessForm.name" class="form-input" placeholder="Wayne Enterprise" required />
          </div>
          <div class="form-group">
            <label class="form-label">Business Type</label>
            <input v-model="businessForm.business_type" class="form-input" placeholder="Retail Store" />
          </div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input v-model="businessForm.email" type="email" class="form-input" placeholder="joe@example.com" />
          </div>
          <div class="form-group">
            <label class="form-label">Website</label>
            <input v-model="businessForm.website" class="form-input" placeholder="https://example.com" />
          </div>
        </div>
      </div>

      <div class="card card-padded" style="border-radius: 16px;">
        <div style="margin-bottom: 22px;">
          <h2 class="card-title-lg">Contact & Address</h2>
          <p class="card-subtitle" style="font-size: 13px;">
            How customers and suppliers can reach your business.
          </p>
        </div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Phone</label>
            <input v-model="businessForm.phone" class="form-input" placeholder="03455667890" />
          </div>
          <div class="form-group">
            <label class="form-label">Street Address</label>
            <input v-model="businessForm.street_address" class="form-input" placeholder="House 12, Street 5..." />
          </div>
          <div class="form-group">
            <label class="form-label">City</label>
            <input v-model="businessForm.city" class="form-input" placeholder="Karachi" />
          </div>
          <div class="form-grid-2" style="gap: 14px;">
            <div class="form-group">
              <label class="form-label">Country</label>
              <input v-model="businessForm.country" class="form-input" placeholder="Pakistan" />
            </div>
            <div class="form-group">
              <label class="form-label">Postal Code</label>
              <input v-model="businessForm.postal_code" class="form-input" placeholder="75400" />
            </div>
          </div>
        </div>

        <div style="display: flex; justify-content: flex-end; margin-top: 24px;">
          <button type="submit" class="btn btn-primary" :disabled="saving">
            {{ saving ? 'Saving...' : 'Save Business Settings' }}
          </button>
        </div>
      </div>
    </form>

    <div v-else-if="activeTab === 'users'" style="display: flex; flex-direction: column; gap: 24px;">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title-lg">Users</h2>
            <p class="card-subtitle">Manage staff accounts and assign RBAC roles (/users & /roles)</p>
          </div>
          <button type="button" class="btn btn-primary" @click="showUserModal = true">
            <Plus :size="16" /> Add User
          </button>
        </div>

        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>NAME</th>
                <th>EMAIL</th>
                <th>ROLE</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in users" :key="u.id">
                <td class="cell-strong">{{ u.name }}</td>
                <td class="cell-muted">{{ u.email }}</td>
                <td>
                  <select
                    :value="u.role_id"
                    class="filter-select"
                    style="height: 32px; font-size: 12px;"
                    @change="changeUserRole(u, $event.target.value)"
                  >
                    <option v-for="r in roles" :key="r.id" :value="r.id">{{ r.name }}</option>
                  </select>
                </td>
                <td><span class="badge badge-success">{{ u.status }}</span></td>
                <td>
                  <button type="button" class="icon-btn danger" :disabled="u.id === auth.user?.id" @click="deleteUser(u)">
                    <Trash2 :size="15" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card card-padded">
        <h3 class="card-title" style="margin-bottom: 14px;">System Roles</h3>
        <div class="kpi-grid-4" style="margin-bottom: 0;">
          <div v-for="r in roles" :key="r.id" style="padding: 14px; border: 1px solid var(--border-color); border-radius: 10px;">
            <div style="display: flex; align-items: center; gap: 8px; font-weight: 600; text-transform: capitalize;">
              <Shield :size="16" color="#2563eb" />
              {{ r.name }}
            </div>
            <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">{{ r.description }}</div>
            <div style="font-size: 11px; color: var(--text-subtle); margin-top: 8px;">
              {{ (r.permissions || []).join(', ') }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="activeTab === 'security'" class="card card-padded" style="max-width: 600px;">
      <h2 class="card-title-lg" style="margin-bottom: 6px;">Account & Password</h2>
      <p class="card-subtitle" style="margin-bottom: 20px;">
        Signed in as {{ auth.user?.name }} ({{ auth.user?.email }})
      </p>

      <form @submit.prevent="updatePassword" style="display: flex; flex-direction: column; gap: 14px;">
        <div class="form-group">
          <label class="form-label">Current Password</label>
          <input v-model="passwordForm.current_password" type="password" class="form-input" required />
        </div>
        <div class="form-group">
          <label class="form-label">New Password</label>
          <input v-model="passwordForm.new_password" type="password" class="form-input" minlength="6" required />
        </div>
        <div class="form-group">
          <label class="form-label">Confirm New Password</label>
          <input v-model="passwordForm.confirm_password" type="password" class="form-input" required />
        </div>
        <div style="margin-top: 8px;">
          <button type="submit" class="btn btn-primary">Change Password</button>
        </div>
      </form>
    </div>

    <div v-else class="card card-padded" style="max-width: 660px;">
      <h2 class="card-title-lg" style="margin-bottom: 6px;">API Connection Settings</h2>
      <p class="card-subtitle" style="margin-bottom: 20px;">
        Backend REST API base endpoint (defaults to http://localhost:5000/api/v1).
      </p>

      <div style="display: flex; flex-direction: column; gap: 16px;">
        <div class="form-group">
          <label class="form-label">API Base URL</label>
          <input v-model="apiBaseUrl" class="form-input" placeholder="http://localhost:5000/api/v1" />
        </div>

        <div style="display: flex; gap: 12px; flex-wrap: wrap; margin-top: 8px;">
          <button type="button" class="btn btn-primary" @click="saveApiSettings">Save Connection Settings</button>
        </div>
      </div>
    </div>

    <div v-if="showUserModal" class="modal-backdrop" @click.self="showUserModal = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="card-title">Add User</h3>
          <button type="button" class="icon-btn" @click="showUserModal = false"><X :size="16" /></button>
        </div>
        <form @submit.prevent="createUser">
          <div class="modal-body" style="display: flex; flex-direction: column; gap: 14px;">
            <div class="form-group">
              <label class="form-label">Full Name</label>
              <input v-model="userForm.name" class="form-input" required />
            </div>
            <div class="form-group">
              <label class="form-label">Email</label>
              <input v-model="userForm.email" type="email" class="form-input" required />
            </div>
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Password</label>
                <input v-model="userForm.password" type="password" class="form-input" required />
              </div>
              <div class="form-group">
                <label class="form-label">Role</label>
                <select v-model="userForm.role_id" class="form-select">
                  <option v-for="r in roles" :key="r.id" :value="r.id">{{ r.name }}</option>
                </select>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showUserModal = false">Cancel</button>
            <button type="submit" class="btn btn-primary">Create User</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

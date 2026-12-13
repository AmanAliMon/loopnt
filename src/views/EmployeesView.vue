<script setup>
import { ref, onMounted } from 'vue'
import { employeesApi } from '@/api/services'
import { useToastStore } from '@/stores/toast'
import { UserCheck, Plus, Clock, Pencil, Trash2, X } from 'lucide-vue-next'

const toast = useToastStore()

const employees = ref([])
const showFormModal = ref(false)
const editingEmp = ref(null)
const form = ref({ name: '', email: '', phone: '', role: '', department: '' })

const showHoursModal = ref(false)
const hoursTarget = ref(null)
const hoursForm = ref({ start: '09:00', end: '17:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] })

const allDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

async function loadEmployees() {
  try {
    const res = await employeesApi.list()
    employees.value = res.data || []
  } catch (err) {
    toast.error(err.message)
  }
}

function openCreate() {
  editingEmp.value = null
  form.value = { name: '', email: '', phone: '', role: 'Consultant', department: 'Operations' }
  showFormModal.value = true
}

function openEdit(e) {
  editingEmp.value = e
  form.value = { name: e.name, email: e.email || '', phone: e.phone || '', role: e.role || '', department: e.department || '' }
  showFormModal.value = true
}

async function saveEmployee() {
  try {
    if (editingEmp.value) {
      await employeesApi.update(editingEmp.value.id, form.value)
      toast.success('Employee updated')
    } else {
      await employeesApi.create(form.value)
      toast.success('Employee added')
    }
    showFormModal.value = false
    await loadEmployees()
  } catch (err) {
    toast.error(err.message)
  }
}

async function deactivate(e) {
  if (!confirm(`Deactivate employee "${e.name}"?`)) return
  try {
    await employeesApi.remove(e.id)
    toast.success('Employee deactivated')
    await loadEmployees()
  } catch (err) {
    toast.error(err.message)
  }
}

function openWorkingHours(e) {
  hoursTarget.value = e
  hoursForm.value = {
    start: e.working_hours?.start || '09:00',
    end: e.working_hours?.end || '17:00',
    days: [...(e.working_hours?.days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'])]
  }
  showHoursModal.value = true
}

function toggleDay(day) {
  const idx = hoursForm.value.days.indexOf(day)
  if (idx === -1) hoursForm.value.days.push(day)
  else hoursForm.value.days.splice(idx, 1)
}

async function saveHours() {
  try {
    await employeesApi.setWorkingHours(hoursTarget.value.id, hoursForm.value)
    toast.success('Working hours updated')
    showHoursModal.value = false
    await loadEmployees()
  } catch (err) {
    toast.error(err.message)
  }
}

onMounted(loadEmployees)
</script>

<template>
  <div>
    <div class="kpi-grid-3">
      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Staff Members</div>
            <div class="kpi-value">{{ employees.length }}</div>
          </div>
          <div class="kpi-icon-box"><UserCheck :size="22" /></div>
        </div>
        <div class="kpi-trend">Available for appointment scheduling</div>
      </div>
    </div>

    <div class="toolbar">
      <div class="toolbar-left">
        <h2 class="card-title-lg">Employees & Working Hours</h2>
      </div>
      <div class="toolbar-right">
        <button type="button" class="btn btn-primary" @click="openCreate">
          <Plus :size="16" /> Add Employee
        </button>
      </div>
    </div>

    <div class="card">
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>NAME</th>
              <th>ROLE</th>
              <th>DEPARTMENT</th>
              <th>WORKING HOURS</th>
              <th>STATUS</th>
              <th>ACTION</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in employees" :key="e.id">
              <td>
                <div class="cell-strong">{{ e.name }}</div>
                <div style="font-size: 11px; color: var(--text-subtle);">{{ e.email }}</div>
              </td>
              <td>{{ e.role }}</td>
              <td class="cell-muted">{{ e.department }}</td>
              <td class="cell-muted">
                {{ e.working_hours?.start }} – {{ e.working_hours?.end }} ({{ (e.working_hours?.days || []).join(', ') }})
              </td>
              <td>
                <span class="badge" :class="e.status === 'active' ? 'badge-success' : 'badge-neutral'">{{ e.status }}</span>
              </td>
              <td>
                <div class="action-group">
                  <button type="button" class="icon-btn" title="Working Hours" @click="openWorkingHours(e)">
                    <Clock :size="15" />
                  </button>
                  <button type="button" class="icon-btn" title="Edit" @click="openEdit(e)">
                    <Pencil :size="15" />
                  </button>
                  <button type="button" class="icon-btn danger" title="Deactivate" @click="deactivate(e)">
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
          <h3 class="card-title">{{ editingEmp ? 'Edit Employee' : 'Add Employee' }}</h3>
          <button type="button" class="icon-btn" @click="showFormModal = false"><X :size="16" /></button>
        </div>
        <form @submit.prevent="saveEmployee">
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
                <input v-model="form.phone" class="form-input" />
              </div>
            </div>
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Role</label>
                <input v-model="form.role" class="form-input" />
              </div>
              <div class="form-group">
                <label class="form-label">Department</label>
                <input v-model="form.department" class="form-input" />
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showFormModal = false">Cancel</button>
            <button type="submit" class="btn btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showHoursModal && hoursTarget" class="modal-backdrop" @click.self="showHoursModal = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="card-title">Working Hours — {{ hoursTarget.name }}</h3>
          <button type="button" class="icon-btn" @click="showHoursModal = false"><X :size="16" /></button>
        </div>
        <div class="modal-body" style="display: flex; flex-direction: column; gap: 14px;">
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Start Time</label>
              <input v-model="hoursForm.start" type="time" class="form-input" />
            </div>
            <div class="form-group">
              <label class="form-label">End Time</label>
              <input v-model="hoursForm.end" type="time" class="form-input" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Working Days</label>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button
                v-for="d in allDays"
                :key="d"
                type="button"
                class="btn btn-sm"
                :class="hoursForm.days.includes(d) ? 'btn-primary' : 'btn-secondary'"
                @click="toggleDay(d)"
              >
                {{ d }}
              </button>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" @click="showHoursModal = false">Cancel</button>
          <button type="button" class="btn btn-primary" @click="saveHours">Save Working Hours</button>
        </div>
      </div>
    </div>
  </div>
</template>

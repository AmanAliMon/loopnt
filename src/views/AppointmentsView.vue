<script setup>
import { ref, onMounted, watch } from 'vue'
import { appointmentsApi, customersApi, employeesApi } from '@/api/services'
import { useToastStore } from '@/stores/toast'
import { Calendar, Clock, CheckCircle2, Plus, Check, CalendarClock, XCircle, X } from 'lucide-vue-next'

const toast = useToastStore()

const activeTab = ref('all')
const appointments = ref([])
const customers = ref([])
const employees = ref([])
const statusFilter = ref('')
const employeeFilter = ref('')

const showBookModal = ref(false)
const bookForm = ref({
  customer_id: '',
  employee_id: '',
  title: 'Business Consultation',
  description: '',
  date: new Date().toISOString().slice(0, 10),
  duration: 30,
  selectedSlot: null,
  notes: ''
})
const availableSlots = ref([])
const loadingSlots = ref(false)

const showRescheduleModal = ref(false)
const rescheduleTarget = ref(null)
const rescheduleDate = ref(new Date().toISOString().slice(0, 10))
const rescheduleSlots = ref([])
const rescheduleSelected = ref(null)

function badgeClass(s) {
  if (s === 'confirmed') return 'badge-success'
  if (s === 'scheduled') return 'badge-info'
  if (s === 'cancelled') return 'badge-danger'
  return 'badge-neutral'
}

function formatTimeRange(start, end) {
  const s = new Date(start)
  const e = new Date(end)
  return `${s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${s.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – ${e.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
}

async function loadMeta() {
  try {
    const [cRes, eRes] = await Promise.all([customersApi.list({ limit: 100 }), employeesApi.list()])
    customers.value = cRes.data || []
    employees.value = eRes.data || []
  } catch (err) {
    toast.error(err.message)
  }
}

async function loadAppointments() {
  try {
    let res
    if (activeTab.value === 'today') {
      res = await appointmentsApi.today()
    } else if (activeTab.value === 'upcoming') {
      res = await appointmentsApi.upcoming()
    } else {
      res = await appointmentsApi.list({
        status: statusFilter.value || undefined,
        employee_id: employeeFilter.value || undefined
      })
    }
    appointments.value = res.data || []
  } catch (err) {
    toast.error(err.message)
  }
}

async function fetchAvailability(date, employeeId, duration = 30) {
  if (!date || !employeeId) return []
  const res = await appointmentsApi.availability({ date, employee_id: employeeId, duration })
  return res.data?.available_slots || []
}

async function refreshBookSlots() {
  loadingSlots.value = true
  try {
    availableSlots.value = await fetchAvailability(bookForm.value.date, bookForm.value.employee_id, bookForm.value.duration)
    bookForm.value.selectedSlot = availableSlots.value[0] || null
  } catch (err) {
    toast.error(err.message)
  } finally {
    loadingSlots.value = false
  }
}

function openBookModal() {
  bookForm.value = {
    customer_id: customers.value[0]?.id || '',
    employee_id: employees.value[0]?.id || '',
    title: 'Business Consultation',
    description: '',
    date: new Date().toISOString().slice(0, 10),
    duration: 30,
    selectedSlot: null,
    notes: ''
  }
  showBookModal.value = true
  refreshBookSlots()
}

async function submitBooking() {
  if (!bookForm.value.selectedSlot) {
    toast.error('Please select an available time slot')
    return
  }
  try {
    await appointmentsApi.create({
      customer_id: Number(bookForm.value.customer_id),
      employee_id: Number(bookForm.value.employee_id),
      title: bookForm.value.title,
      description: bookForm.value.description,
      start_time: bookForm.value.selectedSlot.start_time,
      end_time: bookForm.value.selectedSlot.end_time,
      notes: bookForm.value.notes
    })
    toast.success('Appointment scheduled')
    showBookModal.value = false
    await loadAppointments()
  } catch (err) {
    toast.error(err.message)
  }
}

async function confirmAppt(a) {
  try {
    await appointmentsApi.confirm(a.id)
    toast.success('Appointment confirmed')
    await loadAppointments()
  } catch (err) {
    toast.error(err.message)
  }
}

async function cancelAppt(a) {
  if (!confirm(`Cancel appointment "${a.title}"?`)) return
  try {
    await appointmentsApi.cancel(a.id)
    toast.success('Appointment cancelled')
    await loadAppointments()
  } catch (err) {
    toast.error(err.message)
  }
}

async function openReschedule(a) {
  rescheduleTarget.value = a
  rescheduleDate.value = a.start_time.slice(0, 10)
  showRescheduleModal.value = true
  rescheduleSlots.value = await fetchAvailability(rescheduleDate.value, a.employee_id, 30)
  rescheduleSelected.value = rescheduleSlots.value[0] || null
}

async function refreshRescheduleSlots() {
  if (!rescheduleTarget.value) return
  rescheduleSlots.value = await fetchAvailability(rescheduleDate.value, rescheduleTarget.value.employee_id, 30)
  rescheduleSelected.value = rescheduleSlots.value[0] || null
}

async function submitReschedule() {
  if (!rescheduleSelected.value) {
    toast.error('Select a new slot')
    return
  }
  try {
    await appointmentsApi.reschedule(rescheduleTarget.value.id, {
      start_time: rescheduleSelected.value.start_time,
      end_time: rescheduleSelected.value.end_time
    })
    toast.success('Appointment rescheduled')
    showRescheduleModal.value = false
    await loadAppointments()
  } catch (err) {
    toast.error(err.message)
  }
}

watch([activeTab, statusFilter, employeeFilter], loadAppointments)

onMounted(async () => {
  await loadMeta()
  await loadAppointments()
})
</script>

<template>
  <div>
    <div class="kpi-grid-3">
      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Total Appointments</div>
            <div class="kpi-value">{{ appointments.length }}</div>
          </div>
          <div class="kpi-icon-box"><Calendar :size="22" /></div>
        </div>
        <div class="kpi-trend">Synced with AI Receptionist</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Confirmed</div>
            <div class="kpi-value">{{ appointments.filter((a) => a.status === 'confirmed').length }}</div>
          </div>
          <div class="kpi-icon-box success"><CheckCircle2 :size="22" /></div>
        </div>
        <div class="kpi-trend up">Ready for service</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Scheduled</div>
            <div class="kpi-value">{{ appointments.filter((a) => a.status === 'scheduled').length }}</div>
          </div>
          <div class="kpi-icon-box"><Clock :size="22" /></div>
        </div>
        <div class="kpi-trend">Awaiting confirmation</div>
      </div>
    </div>

    <div class="tabs-bar">
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'all' }" @click="activeTab = 'all'">All</button>
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'today' }" @click="activeTab = 'today'">Today</button>
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'upcoming' }" @click="activeTab = 'upcoming'">Upcoming</button>
    </div>

    <div class="toolbar">
      <div class="toolbar-left">
        <select v-if="activeTab === 'all'" v-model="statusFilter" class="filter-select">
          <option value="">All Status</option>
          <option value="scheduled">Scheduled</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select v-if="activeTab === 'all'" v-model="employeeFilter" class="filter-select">
          <option value="">All Staff</option>
          <option v-for="e in employees" :key="e.id" :value="e.id">{{ e.name }}</option>
        </select>
      </div>
      <div class="toolbar-right">
        <button type="button" class="btn btn-primary" @click="openBookModal">
          <Plus :size="16" /> Book Appointment
        </button>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title-lg">Appointments Schedule</h2>
      </div>

      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>TITLE</th>
              <th>CUSTOMER</th>
              <th>STAFF</th>
              <th>TIME SLOT</th>
              <th>STATUS</th>
              <th>ACTION</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="appointments.length === 0">
              <td colspan="7" class="empty-state">No appointments found.</td>
            </tr>
            <tr v-for="a in appointments" :key="a.id">
              <td class="cell-strong">#{{ a.id }}</td>
              <td>
                <div class="cell-strong">{{ a.title }}</div>
                <div style="font-size: 11px; color: var(--text-subtle);">{{ a.description }}</div>
              </td>
              <td>{{ a.customer_name }}</td>
              <td>{{ a.employee_name }}</td>
              <td class="cell-muted">{{ formatTimeRange(a.start_time, a.end_time) }}</td>
              <td><span class="badge" :class="badgeClass(a.status)">{{ a.status }}</span></td>
              <td>
                <div class="action-group">
                  <button
                    v-if="a.status === 'scheduled'"
                    type="button"
                    class="icon-btn"
                    title="Confirm"
                    @click="confirmAppt(a)"
                  >
                    <Check :size="15" />
                  </button>
                  <button
                    v-if="a.status !== 'cancelled'"
                    type="button"
                    class="icon-btn"
                    title="Reschedule"
                    @click="openReschedule(a)"
                  >
                    <CalendarClock :size="15" />
                  </button>
                  <button
                    v-if="a.status !== 'cancelled'"
                    type="button"
                    class="icon-btn danger"
                    title="Cancel"
                    @click="cancelAppt(a)"
                  >
                    <XCircle :size="15" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="showBookModal" class="modal-backdrop" @click.self="showBookModal = false">
      <div class="modal-card wide">
        <div class="modal-header">
          <h3 class="card-title">Book Appointment</h3>
          <button type="button" class="icon-btn" @click="showBookModal = false"><X :size="16" /></button>
        </div>
        <form @submit.prevent="submitBooking">
          <div class="modal-body" style="display: flex; flex-direction: column; gap: 14px;">
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Customer</label>
                <select v-model="bookForm.customer_id" class="form-select" required>
                  <option v-for="c in customers" :key="c.id" :value="c.id">{{ c.name }} ({{ c.phone }})</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Staff / Consultant</label>
                <select v-model="bookForm.employee_id" class="form-select" @change="refreshBookSlots" required>
                  <option v-for="e in employees" :key="e.id" :value="e.id">{{ e.name }} — {{ e.role }}</option>
                </select>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Date</label>
                <input v-model="bookForm.date" type="date" class="form-input" @change="refreshBookSlots" required />
              </div>
              <div class="form-group">
                <label class="form-label">Title</label>
                <input v-model="bookForm.title" class="form-input" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Available Time Slots (Live Check)</label>
              <div v-if="loadingSlots" style="font-size: 13px; color: var(--text-muted);">Checking availability...</div>
              <div v-else-if="availableSlots.length === 0" style="font-size: 13px; color: var(--danger-text);">
                No available slots for this staff member on selected date.
              </div>
              <div v-else style="display: flex; flex-wrap: wrap; gap: 8px;">
                <button
                  v-for="slot in availableSlots"
                  :key="slot.start_time"
                  type="button"
                  class="btn btn-sm"
                  :class="bookForm.selectedSlot?.start_time === slot.start_time ? 'btn-primary' : 'btn-secondary'"
                  @click="bookForm.selectedSlot = slot"
                >
                  {{ slot.start_time.slice(11, 16) }} – {{ slot.end_time.slice(11, 16) }}
                </button>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Notes</label>
              <textarea v-model="bookForm.notes" class="form-textarea"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showBookModal = false">Cancel</button>
            <button type="submit" class="btn btn-primary" :disabled="!bookForm.selectedSlot">Confirm Booking</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showRescheduleModal && rescheduleTarget" class="modal-backdrop" @click.self="showRescheduleModal = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3 class="card-title">Reschedule — {{ rescheduleTarget.title }}</h3>
          <button type="button" class="icon-btn" @click="showRescheduleModal = false"><X :size="16" /></button>
        </div>
        <div class="modal-body" style="display: flex; flex-direction: column; gap: 14px;">
          <div class="form-group">
            <label class="form-label">New Date</label>
            <input v-model="rescheduleDate" type="date" class="form-input" @change="refreshRescheduleSlots" />
          </div>
          <div class="form-group">
            <label class="form-label">Available Slots</label>
            <div style="display: flex; flex-wrap: wrap; gap: 8px;">
              <button
                v-for="slot in rescheduleSlots"
                :key="slot.start_time"
                type="button"
                class="btn btn-sm"
                :class="rescheduleSelected?.start_time === slot.start_time ? 'btn-primary' : 'btn-secondary'"
                @click="rescheduleSelected = slot"
              >
                {{ slot.start_time.slice(11, 16) }} – {{ slot.end_time.slice(11, 16) }}
              </button>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" @click="showRescheduleModal = false">Cancel</button>
          <button type="button" class="btn btn-primary" @click="submitReschedule">Save New Time</button>
        </div>
      </div>
    </div>
  </div>
</template>

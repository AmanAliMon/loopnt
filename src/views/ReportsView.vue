<script setup>
import { ref, onMounted } from 'vue'
import { dashboardApi } from '@/api/services'
import { useToastStore } from '@/stores/toast'
import { BarChart3, DollarSign, Package, Users } from 'lucide-vue-next'

const toast = useToastStore()

const activeTab = ref('inventory')
const invReport = ref({ valuation: 0, retail_value: 0, items: [] })
const salesReport = ref({ total_revenue: 0, series: [] })
const ordersReport = ref([])
const apptReport = ref([])
const customersReport = ref([])

const formatMoney = (v) => '$' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

async function loadReports() {
  try {
    const [inv, sales, ord, appt, cust] = await Promise.all([
      dashboardApi.reportInventory(),
      dashboardApi.reportSales(),
      dashboardApi.reportOrders(),
      dashboardApi.reportAppointments(),
      dashboardApi.reportCustomers()
    ])
    invReport.value = inv.data || invReport.value
    salesReport.value = sales.data || salesReport.value
    ordersReport.value = ord.data || []
    apptReport.value = appt.data || []
    customersReport.value = cust.data || []
  } catch (err) {
    toast.error(err.message)
  }
}

onMounted(loadReports)
</script>

<template>
  <div>
    <div class="kpi-grid-3">
      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Inventory Cost Valuation</div>
            <div class="kpi-value">{{ formatMoney(invReport.valuation) }}</div>
          </div>
          <div class="kpi-icon-box"><Package :size="22" /></div>
        </div>
        <div class="kpi-trend">Retail Value: {{ formatMoney(invReport.retail_value) }}</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Total Sales Revenue</div>
            <div class="kpi-value">{{ formatMoney(salesReport.total_revenue) }}</div>
          </div>
          <div class="kpi-icon-box success"><DollarSign :size="22" /></div>
        </div>
        <div class="kpi-trend up">{{ ordersReport.length }} orders recorded</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <div>
            <div class="kpi-label">Customer Reach</div>
            <div class="kpi-value">{{ customersReport.length }}</div>
          </div>
          <div class="kpi-icon-box"><Users :size="22" /></div>
        </div>
        <div class="kpi-trend">{{ apptReport.length }} total appointments</div>
      </div>
    </div>

    <div class="tabs-bar">
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'inventory' }" @click="activeTab = 'inventory'">
        Inventory Report
      </button>
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'customers' }" @click="activeTab = 'customers'">
        Customer Report
      </button>
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'orders' }" @click="activeTab = 'orders'">
        Order Report
      </button>
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'appointments' }" @click="activeTab = 'appointments'">
        Appointment Report
      </button>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title-lg" style="display: flex; align-items: center; gap: 8px;">
          <BarChart3 :size="18" color="#2563eb" />
          {{ activeTab.charAt(0).toUpperCase() + activeTab.slice(1) }} Report
        </h2>
      </div>

      <div class="table-wrapper" v-if="activeTab === 'inventory'">
        <table class="data-table">
          <thead>
            <tr>
              <th>PRODUCT</th>
              <th>SKU</th>
              <th>CURRENT STOCK</th>
              <th>MIN STOCK</th>
              <th>RETAIL VALUE</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="i in invReport.items" :key="i.id">
              <td class="cell-strong">{{ i.name }}</td>
              <td class="cell-muted">{{ i.sku }}</td>
              <td class="cell-strong">{{ i.stock }}</td>
              <td>{{ i.min_stock }}</td>
              <td class="cell-strong">{{ formatMoney(i.value) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="table-wrapper" v-else-if="activeTab === 'customers'">
        <table class="data-table">
          <thead>
            <tr>
              <th>CUSTOMER</th>
              <th>PHONE</th>
              <th>ORDERS</th>
              <th>TOTAL SPENT</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in customersReport" :key="c.id">
              <td class="cell-strong">{{ c.name }}</td>
              <td>{{ c.phone }}</td>
              <td class="cell-strong">{{ c.orders_count }}</td>
              <td class="cell-strong">{{ formatMoney(c.total_spent) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="table-wrapper" v-else-if="activeTab === 'orders'">
        <table class="data-table">
          <thead>
            <tr>
              <th>ORDER</th>
              <th>CUSTOMER</th>
              <th>STATUS</th>
              <th>TOTAL</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in ordersReport" :key="o.id">
              <td class="cell-strong">#{{ o.order_number }}</td>
              <td>{{ o.customer_name }}</td>
              <td><span class="badge badge-info">{{ o.status }}</span></td>
              <td class="cell-strong">{{ formatMoney(o.total) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="table-wrapper" v-else>
        <table class="data-table">
          <thead>
            <tr>
              <th>TITLE</th>
              <th>CUSTOMER</th>
              <th>STAFF</th>
              <th>STATUS</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in apptReport" :key="a.id">
              <td class="cell-strong">{{ a.title }}</td>
              <td>{{ a.customer_name }}</td>
              <td>{{ a.employee_name }}</td>
              <td><span class="badge badge-info">{{ a.status }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

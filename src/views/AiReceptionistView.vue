<script setup>
import { ref, onMounted } from 'vue'
import { aiApi, mcpApi } from '@/api/services'
import { useToastStore } from '@/stores/toast'
import { Bot, Send, Wrench, Sparkles, Play } from 'lucide-vue-next'

const toast = useToastStore()

const activeTab = ref('chat')
const chatInput = ref('')
const messages = ref([
  { role: 'assistant', text: 'Hello! I am the SIBMS AI Receptionist connected to /api/v1/ai/*. Ask me about product stock, appointment slots, or business hours.' }
])
const sending = ref(false)
const services = ref([])

const mcpTools = [
  { name: 'get_business_summary', desc: 'Retrieve business overview', sample: '{}' },
  { name: 'search_products', desc: 'Search product catalogue', sample: '{"query": "wireless", "available_only": true}' },
  { name: 'get_product', desc: 'Retrieve product information', sample: '{"product_id": 101}' },
  { name: 'check_inventory', desc: 'Check available stock', sample: '{"product_id": 101}' },
  { name: 'add_stock', desc: 'Add inventory', sample: '{"product_id": 101, "quantity": 5, "reason": "MCP restock"}' },
  { name: 'search_customers', desc: 'Find customers', sample: '{"query": "Ayesha"}' },
  { name: 'create_customer', desc: 'Create customer', sample: '{"name": "Nadia Ali", "phone": "+923009998877", "email": "nadia@example.com"}' },
  { name: 'create_order', desc: 'Create an order', sample: '{"customer_id": 12, "items": [{"product_id": 101, "quantity": 1}]}' },
  { name: 'get_order', desc: 'Retrieve order details', sample: '{"order_id": 1048}' },
  { name: 'check_appointment_availability', desc: 'Find free appointment slots', sample: '{"date": "2026-12-12", "employee_id": 5, "duration": 30}' },
  { name: 'book_appointment', desc: 'Book a meeting', sample: '{"customer_id": 12, "employee_id": 5, "title": "MCP Consultation", "start_time": "2026-12-15T10:00:00+05:00", "end_time": "2026-12-15T10:30:00+05:00"}' },
  { name: 'reschedule_appointment', desc: 'Change appointment time', sample: '{"appointment_id": 201, "start_time": "2026-12-15T11:00:00+05:00", "end_time": "2026-12-15T11:30:00+05:00"}' },
  { name: 'cancel_appointment', desc: 'Cancel appointment', sample: '{"appointment_id": 202}' }
]

const selectedTool = ref(mcpTools[3])
const toolArgsJson = ref(mcpTools[3].sample)
const toolResult = ref('')
const runningTool = ref(false)

async function sendMessage() {
  const text = chatInput.value.trim()
  if (!text) return
  messages.value.push({ role: 'user', text })
  chatInput.value = ''
  sending.value = true
  try {
    const res = await aiApi.chat({ message: text })
    messages.value.push({
      role: 'assistant',
      text: res.data?.reply || 'Done.',
      actions: res.data?.actions || []
    })
  } catch (err) {
    toast.error(err.message)
  } finally {
    sending.value = false
  }
}

function selectMcpTool(t) {
  selectedTool.value = t
  toolArgsJson.value = t.sample
  toolResult.value = ''
}

async function runMcpTool() {
  runningTool.value = true
  try {
    const args = JSON.parse(toolArgsJson.value || '{}')
    const res = await mcpApi.invoke(selectedTool.value.name, args)
    toolResult.value = JSON.stringify(res, null, 2)
    toast.success(`Executed MCP tool: ${selectedTool.value.name}`)
  } catch (err) {
    toolResult.value = JSON.stringify({ success: false, error: err.message }, null, 2)
    toast.error(err.message)
  } finally {
    runningTool.value = false
  }
}

onMounted(async () => {
  try {
    const res = await aiApi.services()
    services.value = res.data || []
  } catch {
  }
})
</script>

<template>
  <div>
    <div class="tabs-bar">
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'chat' }" @click="activeTab = 'chat'">
        AI Receptionist (/ai/chat)
      </button>
      <button type="button" class="tab-btn" :class="{ active: activeTab === 'mcp' }" @click="activeTab = 'mcp'">
        MCP Tools Console (/mcp)
      </button>
    </div>

    <div v-if="activeTab === 'chat'" class="dashboard-middle">
      <div class="card" style="display: flex; flex-direction: column; height: 540px;">
        <div class="card-header" style="border-bottom: 1px solid var(--border-color);">
          <div style="display: flex; align-items: center; gap: 10px;">
            <div class="kpi-icon-box" style="width: 36px; height: 36px;"><Bot :size="18" /></div>
            <div>
              <h2 class="card-title">SIBMS AI Receptionist</h2>
              <p class="card-subtitle">Calls shared backend services via /api/v1/ai/*</p>
            </div>
          </div>
        </div>

        <div style="flex: 1; overflow-y: auto; padding: 20px; display: flex; flex-direction: column; gap: 12px; background: var(--bg-page);">
          <div
            v-for="(m, idx) in messages"
            :key="idx"
            style="max-width: 80%; padding: 12px 16px; border-radius: 12px; font-size: 13px; line-height: 19px;"
            :style="
              m.role === 'user'
                ? { alignSelf: 'flex-end', background: '#2563eb', color: '#ffffff' }
                : { alignSelf: 'flex-start', background: '#ffffff', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }
            "
          >
            <div>{{ m.text }}</div>
            <div v-if="m.actions?.length" style="margin-top: 6px; font-size: 11px; opacity: 0.8;">
              Tools invoked: {{ m.actions.map((a) => a.tool).join(', ') }}
            </div>
          </div>
        </div>

        <form @submit.prevent="sendMessage" style="padding: 14px 16px; border-top: 1px solid var(--border-color); display: flex; gap: 10px;">
          <input
            v-model="chatInput"
            class="form-input"
            placeholder="Ask about mouse stock, appointment slots, or business hours..."
          />
          <button type="submit" class="btn btn-primary" :disabled="sending">
            <Send :size="16" /> Send
          </button>
        </form>
      </div>

      <div class="card card-padded">
        <h3 class="card-title" style="display: flex; align-items: center; gap: 8px; margin-bottom: 14px;">
          <Sparkles :size="18" color="#2563eb" /> Available AI Services
        </h3>
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div
            v-for="s in services"
            :key="s.id"
            style="padding: 12px 14px; border: 1px solid var(--border-color); border-radius: 10px;"
          >
            <div style="font-weight: 600; font-size: 14px;">{{ s.name }}</div>
            <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">{{ s.description }}</div>
            <div style="font-size: 12px; font-weight: 600; color: #2563eb; margin-top: 6px;">
              {{ s.duration }} mins · {{ s.price > 0 ? '$' + s.price : 'Complimentary' }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="dashboard-middle">
      <div class="card card-padded">
        <h3 class="card-title" style="display: flex; align-items: center; gap: 8px; margin-bottom: 14px;">
          <Wrench :size="18" color="#2563eb" /> MCP Tool Invoker
        </h3>
        <div class="form-group" style="margin-bottom: 14px;">
          <label class="form-label">Selected Tool: {{ selectedTool.name }}</label>
          <p class="card-subtitle">{{ selectedTool.desc }}</p>
        </div>
        <div class="form-group" style="margin-bottom: 14px;">
          <label class="form-label">JSON Arguments</label>
          <textarea v-model="toolArgsJson" class="form-textarea" style="font-family: monospace; min-height: 110px;"></textarea>
        </div>
        <button type="button" class="btn btn-primary" :disabled="runningTool" @click="runMcpTool">
          <Play :size="15" /> Execute MCP Tool
        </button>

        <div v-if="toolResult" style="margin-top: 16px;">
          <label class="form-label">Response Payload</label>
          <pre
            style="background: #0f172a; color: #e2e8f0; padding: 14px; border-radius: 10px; font-size: 12px; overflow-x: auto;"
          >{{ toolResult }}</pre>
        </div>
      </div>

      <div class="card card-padded">
        <h3 class="card-title" style="margin-bottom: 12px;">Registered MCP Tools (13)</h3>
        <div style="display: flex; flex-direction: column; gap: 6px; max-height: 440px; overflow-y: auto;">
          <button
            v-for="t in mcpTools"
            :key="t.name"
            type="button"
            class="dropdown-item"
            :style="selectedTool.name === t.name ? { background: 'var(--primary-soft)', color: 'var(--primary)' } : {}"
            @click="selectMcpTool(t)"
          >
            <div>
              <div style="font-weight: 600;">{{ t.name }}</div>
              <div style="font-size: 11px; color: var(--text-muted);">{{ t.desc }}</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

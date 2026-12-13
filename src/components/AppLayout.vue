<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useNotificationStore } from '@/stores/notifications'
import { useToastStore } from '@/stores/toast'
import {
  LayoutGrid,
  Package,
  ShoppingCart,
  Users,
  Calendar,
  Truck,
  UserCheck,
  BarChart3,
  Bot,
  Settings,
  Bell,
  ChevronDown,
  Menu,
  LogOut,
  CheckCheck,
  Trash2,
  Box
} from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const notifStore = useNotificationStore()
const toast = useToastStore()

const mobileNavOpen = ref(false)
const showUserMenu = ref(false)
const showNotifMenu = ref(false)

const navItems = [
  { label: 'Dashboard', to: '/', icon: LayoutGrid },
  { label: 'Inventory', to: '/inventory', icon: Package },
  { label: 'Order', to: '/orders', icon: ShoppingCart },
  { label: 'Customer', to: '/customers', icon: Users },
  { label: 'Appointments', to: '/appointments', icon: Calendar },
  { label: 'Suppliers', to: '/suppliers', icon: Truck },
  { label: 'Employees', to: '/employees', icon: UserCheck },
  { label: 'Reports', to: '/reports', icon: BarChart3 },
  { label: 'AI & MCP', to: '/ai-receptionist', icon: Bot }
]

const pageTitle = computed(() => route.meta?.title || 'Dashboard')
const pageSubtitle = computed(() => route.meta?.subtitle || 'Welcome back, here’s what’s happening today.')

async function handleLogout() {
  showUserMenu.value = false
  await auth.logout()
  toast.info('Signed out successfully')
  await router.replace('/login')
}

function handleClickOutside(e) {
  if (!e.target.closest('.user-menu-wrapper')) showUserMenu.value = false
  if (!e.target.closest('.notif-menu-wrapper')) showNotifMenu.value = false
}

onMounted(() => {
  notifStore.fetch()
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<template>
  <div class="app-shell">
    <div class="sidebar-overlay" :class="{ open: mobileNavOpen }" @click="mobileNavOpen = false"></div>

    <aside class="sidebar" :class="{ open: mobileNavOpen }">
      <router-link to="/" class="sidebar-brand" @click="mobileNavOpen = false">
        <div class="brand-logo">
          <Box :size="20" />
        </div>
        <div>
          <div class="brand-title">SIBMS</div>
          <div class="brand-subtitle">Smart Inventory & Business</div>
        </div>
      </router-link>

      <div class="sidebar-section-label">MAIN MENU</div>

      <nav class="sidebar-nav">
        <router-link
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="nav-item"
          :class="{ active: route.path === item.to }"
          @click="mobileNavOpen = false"
        >
          <component :is="item.icon" :size="20" class="nav-icon" />
          <span>{{ item.label }}</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <div class="sidebar-divider"></div>
        <router-link
          to="/settings"
          class="nav-item"
          :class="{ active: route.path === '/settings' }"
          @click="mobileNavOpen = false"
        >
          <Settings :size="20" class="nav-icon" />
          <span>Settings</span>
        </router-link>
      </div>
    </aside>

    <div class="main-area">
      <header class="topbar">
        <div class="topbar-left">
          <button type="button" class="mobile-menu-btn" @click="mobileNavOpen = !mobileNavOpen">
            <Menu :size="20" />
          </button>
          <div>
            <h1 class="page-title">{{ pageTitle }}</h1>
            <p class="page-subtitle">{{ pageSubtitle }}</p>
          </div>
        </div>

        <div class="topbar-right">
          <div class="notif-menu-wrapper" style="position: relative;">
            <button
              type="button"
              class="icon-btn"
              @click.stop="showNotifMenu = !showNotifMenu"
              aria-label="Notifications"
            >
              <Bell :size="18" />
              <span v-if="notifStore.unreadCount > 0" class="notif-badge">
                {{ notifStore.unreadCount }}
              </span>
            </button>

            <div v-if="showNotifMenu" class="dropdown-panel" style="width: 330px; padding: 0;">
              <div
                style="padding: 12px 14px; border-bottom: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between;"
              >
                <span style="font-weight: 600; font-size: 13px;">Notifications</span>
                <button
                  type="button"
                  class="btn btn-sm btn-secondary"
                  style="height: 26px; font-size: 11px;"
                  @click="notifStore.readAll()"
                >
                  <CheckCheck :size="13" />
                  Mark all read
                </button>
              </div>
              <div style="max-height: 280px; overflow-y: auto;">
                <div v-if="notifStore.items.length === 0" class="empty-state" style="padding: 24px;">
                  No notifications
                </div>
                <div
                  v-for="n in notifStore.items"
                  :key="n.id"
                  @click="notifStore.markRead(n.id)"
                  style="padding: 10px 14px; border-bottom: 1px solid var(--border-light); cursor: pointer; display: flex; justify-content: space-between; gap: 8px;"
                  :style="{ background: n.read ? '#ffffff' : '#eff6ff' }"
                >
                  <div>
                    <div style="font-size: 12px; font-weight: 600; color: var(--text-primary);">
                      {{ n.title }}
                    </div>
                    <div style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">
                      {{ n.message }}
                    </div>
                  </div>
                  <button
                    type="button"
                    @click.stop="notifStore.remove(n.id)"
                    style="background: transparent; border: none; color: var(--text-subtle); cursor: pointer; align-self: flex-start;"
                  >
                    <Trash2 :size="14" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="topbar-divider"></div>

          <div class="user-menu-wrapper" style="position: relative;">
            <div class="user-menu-trigger" @click.stop="showUserMenu = !showUserMenu">
              <div class="avatar-circle">{{ auth.initials }}</div>
              <div class="user-meta">
                <div class="user-name">{{ auth.user?.name || 'Admin User' }}</div>
                <div class="user-role">{{ auth.user?.role || 'Administrator' }}</div>
              </div>
              <ChevronDown :size="16" style="color: var(--text-muted);" />
            </div>

            <div v-if="showUserMenu" class="dropdown-panel">
              <router-link to="/settings" class="dropdown-item" @click="showUserMenu = false">
                <Settings :size="15" />
                Business Settings
              </router-link>
              <router-link to="/settings?tab=security" class="dropdown-item" @click="showUserMenu = false">
                <UserCheck :size="15" />
                Account & Security
              </router-link>
              <div style="height: 1px; background: var(--border-light); margin: 4px 0;"></div>
              <button type="button" class="dropdown-item danger" @click="handleLogout">
                <LogOut :size="15" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main class="page-content">
        <slot />
      </main>
    </div>
  </div>
</template>

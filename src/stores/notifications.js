import { defineStore } from 'pinia'
import { notificationsApi } from '@/api/services'

export const useNotificationStore = defineStore('notifications', {
  state: () => ({
    items: [],
    loading: false
  }),
  getters: {
    unreadCount: (state) => state.items.filter((n) => !n.read).length
  },
  actions: {
    async fetch() {
      this.loading = true
      try {
        const res = await notificationsApi.list()
        this.items = res.data || []
      } catch {
      } finally {
        this.loading = false
      }
    },
    async markRead(id) {
      const res = await notificationsApi.markRead(id)
      const idx = this.items.findIndex((n) => n.id === id)
      if (idx !== -1) this.items[idx] = res.data || { ...this.items[idx], read: true }
    },
    async readAll() {
      await notificationsApi.readAll()
      this.items = this.items.map((n) => ({ ...n, read: true }))
    },
    async remove(id) {
      await notificationsApi.remove(id)
      this.items = this.items.filter((n) => n.id !== id)
    }
  }
})

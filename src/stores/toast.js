import { defineStore } from 'pinia'

export const useToastStore = defineStore('toast', {
  state: () => ({
    items: []
  }),
  actions: {
    push(message, type = 'info', duration = 3500) {
      const id = Date.now() + Math.random()
      this.items.push({ id, message, type })
      setTimeout(() => {
        this.remove(id)
      }, duration)
    },
    success(message) {
      this.push(message, 'success')
    },
    error(message) {
      this.push(message, 'error', 4500)
    },
    info(message) {
      this.push(message, 'info')
    },
    remove(id) {
      this.items = this.items.filter((t) => t.id !== id)
    }
  }
})

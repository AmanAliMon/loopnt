import { defineStore } from 'pinia'
import { authApi } from '@/api/services'
import { apiConfig } from '@/api/client'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: JSON.parse(localStorage.getItem('sibms_user') || 'null'),
    token: apiConfig.getToken(),
    initialized: false,
    loading: false
  }),
  getters: {
    isAuthenticated: (state) => Boolean(state.token),
    initials: (state) => {
      const name = state.user?.name || 'AD'
      const parts = name.trim().split(/\s+/)
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
      return name.slice(0, 2).toUpperCase()
    }
  },
  actions: {
    async login(email, password, remember = true) {
      this.loading = true
      try {
        const res = await authApi.login({ email, password })
        const payload = res?.data ?? res
        const accessToken = payload?.access_token || payload?.token || ''
        const refreshToken = payload?.refresh_token || ''
        if (!accessToken) {
          throw new Error('Server response missing access_token')
        }
        apiConfig.setTokens(accessToken, refreshToken, remember)
        this.token = accessToken
        if (payload?.user) {
          this.user = payload.user
          localStorage.setItem('sibms_user', JSON.stringify(payload.user))
        } else {
          await this.fetchMe()
        }
        this.initialized = true
        return res
      } finally {
        this.loading = false
      }
    },
    async register(payload) {
      this.loading = true
      try {
        const res = await authApi.register(payload)
        const data = res?.data ?? res
        const accessToken = data?.access_token || data?.token || ''
        const refreshToken = data?.refresh_token || ''
        if (accessToken) {
          apiConfig.setTokens(accessToken, refreshToken, true)
          this.token = accessToken
        }
        if (data?.user) {
          this.user = data.user
          localStorage.setItem('sibms_user', JSON.stringify(data.user))
        } else if (accessToken) {
          await this.fetchMe()
        }
        this.initialized = true
        return res
      } finally {
        this.loading = false
      }
    },
    async fetchMe() {
      const currentToken = apiConfig.getToken()
      this.token = currentToken
      if (!currentToken) {
        this.initialized = true
        return null
      }
      try {
        const res = await authApi.me()
        const user = res?.data ?? res
        this.user = user
        localStorage.setItem('sibms_user', JSON.stringify(user))
        return user
      } catch (err) {
        if (err?.status === 401 || err?.status === 403) {
          this.clearSession()
        }
        return null
      } finally {
        this.initialized = true
      }
    },
    async logout() {
      try {
        await authApi.logout()
      } catch {
      }
      this.clearSession()
    },
    clearSession() {
      apiConfig.clearTokens()
      localStorage.removeItem('sibms_user')
      this.token = ''
      this.user = null
    }
  }
})

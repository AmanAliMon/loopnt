<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { Box, Mail, Lock, Eye, EyeOff } from 'lucide-vue-next'

const router = useRouter()
const auth = useAuthStore()
const toast = useToastStore()

const email = ref('')
const password = ref('')
const remember = ref(true)
const showPassword = ref(false)
const errorMsg = ref('')

async function handleLogin() {
  errorMsg.value = ''
  if (!email.value.trim() || !password.value) {
    errorMsg.value = 'Please enter both email and password.'
    return
  }
  try {
    await auth.login(email.value.trim(), password.value, remember.value)
    toast.success('Welcome back to SIBMS!')
    await router.replace('/')
  } catch (err) {
    errorMsg.value = err.message || 'Authentication failed'
    toast.error(errorMsg.value)
  }
}

function handleSocialNotice(provider) {
  toast.info(`${provider} OAuth login requires backend OAuth configuration.`)
}
</script>

<template>
  <div class="auth-split">
    <section class="auth-hero">
      <div style="display: flex; align-items: center; gap: 14px;">
        <div
          style="width: 44px; height: 44px; background: #2563eb; border-radius: 12px; display: flex; align-items: center; justify-content: center;"
        >
          <Box :size="22" color="#ffffff" />
        </div>
        <div>
          <div style="font-size: 22px; font-weight: 700; line-height: 27px; color: #ffffff;">SIBMS</div>
          <div style="font-size: 12px; color: #94a3b8;">Smart Inventory & Business</div>
        </div>
      </div>

      <div style="margin: auto 0;">
        <h1 class="auth-hero-title">Run your inventory and business from one place.</h1>
        <p class="auth-hero-sub">
          Track stock, manage orders and customers, and let AI handle your appointments all in one clean workspace.
        </p>
      </div>

      <div style="font-size: 12px; color: #64748b;">
        Connected to http://localhost:5000/api/v1
      </div>
    </section>

    <section class="auth-form-panel">
      <div class="auth-card">
        <div style="margin-bottom: 24px;">
          <h2 style="margin: 0 0 8px; font-size: 32px; font-weight: 600; line-height: 39px; color: #0f172a;">
            Welcome Back
          </h2>
          <p style="margin: 0; font-size: 15px; color: #64748b;">
            Sign in to your SIBMS account to continue.
          </p>
        </div>

        <form @submit.prevent="handleLogin" style="display: flex; flex-direction: column; gap: 16px;">
          <div
            v-if="errorMsg"
            style="padding: 10px 14px; border-radius: 8px; background: var(--danger-bg); color: var(--danger-text); font-size: 13px; font-weight: 500;"
          >
            {{ errorMsg }}
          </div>

          <div class="form-group">
            <label class="form-label" style="font-weight: 500; font-size: 12px; color: #0f172a;">Email</label>
            <div style="position: relative;">
              <Mail
                :size="16"
                style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #868686;"
              />
              <input
                v-model="email"
                type="email"
                class="form-input"
                placeholder="admin@example.com"
                style="padding-left: 38px; height: 42px; font-size: 13px;"
                required
              />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" style="font-weight: 500; font-size: 12px; color: #0f172a;">Password</label>
            <div style="position: relative;">
              <Lock
                :size="16"
                style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #868686;"
              />
              <input
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                class="form-input"
                placeholder="Password"
                style="padding-left: 38px; padding-right: 38px; height: 42px; font-size: 13px;"
                required
              />
              <button
                type="button"
                @click="showPassword = !showPassword"
                style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: transparent; border: none; color: #868686; cursor: pointer; display: flex;"
              >
                <EyeOff v-if="showPassword" :size="16" />
                <Eye v-else :size="16" />
              </button>
            </div>
          </div>

          <div style="display: flex; align-items: center; justify-content: space-between; font-size: 12px;">
            <label style="display: inline-flex; align-items: center; gap: 8px; color: #64748b; cursor: pointer;">
              <input v-model="remember" type="checkbox" style="width: 15px; height: 15px; accent-color: #2563eb;" />
              Remember Me
            </label>
            <router-link to="/forgot-password" style="color: #0f172a; font-weight: 500;">
              Forgot Password?
            </router-link>
          </div>

          <button
            type="submit"
            class="btn btn-primary"
            style="width: 100%; height: 44px; border-radius: 12px; font-size: 16px; margin-top: 4px;"
            :disabled="auth.loading"
          >
            {{ auth.loading ? 'Signing in...' : 'Login' }}
          </button>
        </form>

        <div style="display: flex; align-items: center; gap: 12px; margin: 22px 0;">
          <div style="flex: 1; height: 1px; background: #e0e0e0;"></div>
          <span style="font-size: 14px; color: #64748b;">Or</span>
          <div style="flex: 1; height: 1px; background: #e0e0e0;"></div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
          <button
            type="button"
            @click="handleSocialNotice('Google')"
            style="height: 48px; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; box-shadow: 0px 0px 2px rgba(0, 0, 0, 0.12); display: flex; align-items: center; justify-content: center; gap: 10px; font-size: 15px; cursor: pointer;"
          >
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
              <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.4 7.3 24 12 24z" />
              <path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10 0 12s.4 3.8 1.2 5.4l4-3.1z" />
              <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.2 2.6 1.2 6.6l4 3.1c1-2.9 3.7-4.9 6.8-4.9z" />
            </svg>
            Google
          </button>

          <button
            type="button"
            @click="handleSocialNotice('Facebook')"
            style="height: 48px; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; box-shadow: 0px 0px 2px rgba(0, 0, 0, 0.12); display: flex; align-items: center; justify-content: center; gap: 10px; font-size: 15px; cursor: pointer;"
          >
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path fill="#1877F2" d="M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07c0 6.02 4.39 11.01 10.13 11.93v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.96h-1.51c-1.49 0-1.95.93-1.95 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.08 24 18.09 24 12.07z" />
            </svg>
            Facebook
          </button>
        </div>

        <div style="text-align: center; margin-top: 24px; font-size: 14px; color: #334155;">
          Don’t have an account?
          <router-link to="/register" style="color: #e53935; font-weight: 600; margin-left: 4px;">
            Register
          </router-link>
        </div>
      </div>
    </section>
  </div>
</template>

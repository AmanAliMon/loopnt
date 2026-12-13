<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { authApi } from '@/api/services'
import { useToastStore } from '@/stores/toast'
import { Box, Mail, Lock, KeyRound } from 'lucide-vue-next'

const router = useRouter()
const toast = useToastStore()

const step = ref(1)
const email = ref('')
const token = ref('')
const newPassword = ref('')
const loading = ref(false)
const errorMsg = ref('')

async function requestReset() {
  errorMsg.value = ''
  loading.value = true
  try {
    await authApi.forgotPassword({ email: email.value })
    toast.success('Reset instructions sent to your email')
    step.value = 2
  } catch (err) {
    errorMsg.value = err.message
  } finally {
    loading.value = false
  }
}

async function submitReset() {
  errorMsg.value = ''
  loading.value = true
  try {
    await authApi.resetPassword({ email: email.value, token: token.value, new_password: newPassword.value })
    toast.success('Password reset successfully. Please sign in.')
    router.push('/login')
  } catch (err) {
    errorMsg.value = err.message
  } finally {
    loading.value = false
  }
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
          <div style="font-size: 22px; font-weight: 700; color: #ffffff;">SIBMS</div>
          <div style="font-size: 12px; color: #94a3b8;">Smart Inventory & Business</div>
        </div>
      </div>

      <div style="margin: auto 0;">
        <h1 class="auth-hero-title">Recover access to your workspace.</h1>
        <p class="auth-hero-sub">
          Reset your password securely using /auth/forgotpassword and /auth/reset-password.
        </p>
      </div>

      <div style="font-size: 12px; color: #64748b;">SIBMS Security</div>
    </section>

    <section class="auth-form-panel">
      <div class="auth-card">
        <div style="margin-bottom: 24px;">
          <h2 style="margin: 0 0 8px; font-size: 28px; font-weight: 600; color: #0f172a;">
            {{ step === 1 ? 'Forgot Password' : 'Reset Password' }}
          </h2>
          <p style="margin: 0; font-size: 14px; color: #64748b;">
            {{ step === 1 ? 'Enter your account email to receive a reset token.' : 'Enter the reset token and choose a new password.' }}
          </p>
        </div>

        <div
          v-if="errorMsg"
          style="padding: 10px 14px; border-radius: 8px; background: var(--danger-bg); color: var(--danger-text); font-size: 13px; margin-bottom: 14px;"
        >
          {{ errorMsg }}
        </div>

        <form v-if="step === 1" @submit.prevent="requestReset" style="display: flex; flex-direction: column; gap: 16px;">
          <div class="form-group">
            <label class="form-label" style="font-size: 12px;">Email</label>
            <div style="position: relative;">
              <Mail :size="16" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #868686;" />
              <input v-model="email" type="email" class="form-input" placeholder="admin@example.com" style="padding-left: 38px;" required />
            </div>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%; height: 44px;" :disabled="loading">
            {{ loading ? 'Sending...' : 'Send Reset Link' }}
          </button>
        </form>

        <form v-else @submit.prevent="submitReset" style="display: flex; flex-direction: column; gap: 16px;">
          <div class="form-group">
            <label class="form-label" style="font-size: 12px;">Reset Token</label>
            <div style="position: relative;">
              <KeyRound :size="16" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #868686;" />
              <input v-model="token" type="text" class="form-input" placeholder="Enter reset token" style="padding-left: 38px;" required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" style="font-size: 12px;">New Password</label>
            <div style="position: relative;">
              <Lock :size="16" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #868686;" />
              <input v-model="newPassword" type="password" class="form-input" placeholder="Minimum 6 characters" style="padding-left: 38px;" required minlength="6" />
            </div>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%; height: 44px;" :disabled="loading">
            {{ loading ? 'Updating...' : 'Reset Password' }}
          </button>
        </form>

        <div style="text-align: center; margin-top: 22px; font-size: 14px;">
          <router-link to="/login" style="color: #2563eb; font-weight: 600;">Back to Sign In</router-link>
        </div>
      </div>
    </section>
  </div>
</template>

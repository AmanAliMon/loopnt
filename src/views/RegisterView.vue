<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { Box, User, Mail, Lock } from 'lucide-vue-next'

const router = useRouter()
const auth = useAuthStore()
const toast = useToastStore()

const name = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const errorMsg = ref('')

async function handleRegister() {
  errorMsg.value = ''
  if (password.value !== confirmPassword.value) {
    errorMsg.value = 'Passwords do not match.'
    return
  }
  try {
    await auth.register({ name: name.value.trim(), email: email.value.trim(), password: password.value })
    toast.success('Account created! Welcome to SIBMS.')
    if (auth.isAuthenticated) {
      await router.replace('/')
    } else {
      await router.replace('/login')
    }
  } catch (err) {
    errorMsg.value = err.message || 'Registration failed'
    toast.error(errorMsg.value)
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
        Connected to http://localhost:5000/api/v1/auth/register
      </div>
    </section>

    <section class="auth-form-panel">
      <div class="auth-card">
        <div style="margin-bottom: 24px;">
          <h2 style="margin: 0 0 8px; font-size: 30px; font-weight: 600; color: #0f172a;">Create Account</h2>
          <p style="margin: 0; font-size: 15px; color: #64748b;">Register your SIBMS workspace account.</p>
        </div>

        <form @submit.prevent="handleRegister" style="display: flex; flex-direction: column; gap: 15px;">
          <div
            v-if="errorMsg"
            style="padding: 10px 14px; border-radius: 8px; background: var(--danger-bg); color: var(--danger-text); font-size: 13px;"
          >
            {{ errorMsg }}
          </div>

          <div class="form-group">
            <label class="form-label" style="font-size: 12px;">Full Name</label>
            <div style="position: relative;">
              <User :size="16" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #868686;" />
              <input v-model="name" type="text" class="form-input" placeholder="Full Name" style="padding-left: 38px;" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" style="font-size: 12px;">Email</label>
            <div style="position: relative;">
              <Mail :size="16" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #868686;" />
              <input v-model="email" type="email" class="form-input" placeholder="name@company.com" style="padding-left: 38px;" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" style="font-size: 12px;">Password</label>
            <div style="position: relative;">
              <Lock :size="16" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #868686;" />
              <input v-model="password" type="password" class="form-input" placeholder="Minimum 6 characters" style="padding-left: 38px;" required minlength="6" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" style="font-size: 12px;">Confirm Password</label>
            <div style="position: relative;">
              <Lock :size="16" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #868686;" />
              <input v-model="confirmPassword" type="password" class="form-input" placeholder="Confirm password" style="padding-left: 38px;" required />
            </div>
          </div>

          <button type="submit" class="btn btn-primary" style="width: 100%; height: 44px; font-size: 15px; margin-top: 4px;" :disabled="auth.loading">
            {{ auth.loading ? 'Creating account...' : 'Register' }}
          </button>
        </form>

        <div style="text-align: center; margin-top: 22px; font-size: 14px; color: #334155;">
          Already have an account?
          <router-link to="/login" style="color: #2563eb; font-weight: 600; margin-left: 4px;">Sign In</router-link>
        </div>
      </div>
    </section>
  </div>
</template>

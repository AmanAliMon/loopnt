<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from '@/components/AppLayout.vue'
import ToastContainer from '@/components/ToastContainer.vue'

const route = useRoute()
const isPublic = computed(() => Boolean(route.meta?.public))
</script>

<template>
  <ToastContainer />
  <router-view v-if="isPublic" />
  <AppLayout v-else>
    <router-view />
  </AppLayout>
</template>

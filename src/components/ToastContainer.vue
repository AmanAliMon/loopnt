<script setup>
import { useToastStore } from '@/stores/toast'
import { X } from 'lucide-vue-next'

const toast = useToastStore()
</script>

<template>
  <div class="toast-stack">
    <div v-for="item in toast.items" :key="item.id" class="toast" :class="item.type">
      <span>{{ item.message }}</span>
      <button
        type="button"
        @click="toast.remove(item.id)"
        style="background: transparent; border: none; color: inherit; cursor: pointer; padding: 0; display: flex;"
      >
        <X :size="15" />
      </button>
    </div>
  </div>
</template>

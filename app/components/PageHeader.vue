<script setup lang="ts">
defineProps<{ title: string, subtitle?: string }>()
</script>

<template>
  <header class="flex items-end justify-between gap-3 pt-3 pb-4">
    <div class="min-w-0">
      <p v-if="subtitle" class="text-sm text-muted">{{ subtitle }}</p>
      <h1 class="text-3xl font-bold tracking-tight truncate">{{ title }}</h1>
    </div>
    <div class="flex gap-1 shrink-0"><slot /></div>
  </header>
</template>

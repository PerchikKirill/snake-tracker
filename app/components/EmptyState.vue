<script setup lang="ts">
defineProps<{ icon: string, title: string, text?: string }>()
</script>

<template>
  <div class="flex flex-col items-center text-center gap-1.5 pt-16 pb-8 px-8">
    <UIcon :name="icon" class="size-14 text-[var(--ui-bg-accented)] mb-2" />
    <p class="text-[1.25rem] font-semibold">{{ title }}</p>
    <p v-if="text" class="text-[0.9375rem] text-muted">{{ text }}</p>
    <div class="mt-3"><slot /></div>
  </div>
</template>

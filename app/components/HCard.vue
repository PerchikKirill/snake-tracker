<script setup lang="ts">
/** Health-style summary card: colored category label, meta + chevron, big value, mini chart. */
defineProps<{ icon: string, label: string, color: string, meta?: string, to?: string }>()
// Resolved in script: calling resolveComponent inside the template renders a dead <nuxtlink> tag
const NuxtLink = resolveComponent('NuxtLink')
</script>

<template>
  <div class="h-card">
    <component :is="to ? NuxtLink : 'div'" :to="to" class="block">
      <div class="flex items-center gap-1.5 min-h-6">
        <UIcon :name="icon" class="size-[1.125rem] shrink-0" :style="{ color }" />
        <span class="font-semibold text-[0.9375rem]" :style="{ color }">{{ label }}</span>
        <span v-if="meta" class="ml-auto text-[0.9375rem] text-muted whitespace-nowrap">{{ meta }}</span>
        <UIcon v-if="to" name="i-ph-caret-right-bold" class="size-3.5 text-[var(--ui-bg-accented)] shrink-0" :class="{ 'ml-auto': !meta }" />
      </div>
      <div class="flex items-end justify-between gap-3 mt-6">
        <div class="min-w-0"><slot /></div>
        <div class="shrink-0"><slot name="viz" /></div>
      </div>
    </component>
    <div v-if="$slots.action" class="mt-4"><slot name="action" /></div>
  </div>
</template>

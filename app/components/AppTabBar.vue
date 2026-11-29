<script setup lang="ts">
const route = useRoute()
const tabs = [
  { to: '/', label: 'Главная', icon: 'i-lucide-house' },
  { to: '/feedings', label: 'Кормления', icon: 'i-lucide-utensils' },
  { to: '/sheds', label: 'Линька', icon: 'i-lucide-sparkles' },
  { to: '/growth', label: 'Рост', icon: 'i-lucide-ruler' },
  { to: '/journal', label: 'Журнал', icon: 'i-lucide-notebook-text' }
]
</script>

<template>
  <nav class="fixed bottom-0 inset-x-0 z-40 border-t border-default bg-default/85 backdrop-blur-xl safe-bottom">
    <ul class="max-w-xl mx-auto grid grid-cols-5">
      <li v-for="t in tabs" :key="t.to">
        <NuxtLink
          :to="t.to"
          class="flex flex-col items-center gap-0.5 pt-2 pb-1 text-[11px] font-medium transition-colors"
          :class="route.path === t.to ? 'text-primary' : 'text-muted'"
        >
          <UIcon :name="t.icon" class="size-6" />
          {{ t.label }}
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>

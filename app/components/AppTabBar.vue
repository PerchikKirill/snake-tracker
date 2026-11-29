<script setup lang="ts">
/**
 * Floating glass capsule with three tabs (Health style).
 * One shared pill slides between tabs instead of fading per tab.
 */
const route = useRoute()
const tabs = [
  { to: '/', label: 'Сводка', icon: 'i-ph-heart-fill', match: ['/'] },
  { to: '/journal', label: 'Журнал', icon: 'i-ph-notebook-fill', match: ['/journal'] },
  { to: '/browse', label: 'Обзор', icon: 'i-ph-squares-four-fill', match: ['/browse', '/feedings', '/sheds', '/growth', '/settings'] }
]
const activeIndex = computed(() => Math.max(0, tabs.findIndex(t => t.match.includes(route.path))))
</script>

<template>
  <nav class="fixed inset-x-0 z-40 px-10 pointer-events-none" style="bottom: max(env(safe-area-inset-bottom), 0.75rem)" aria-label="Разделы">
    <div class="tabbar pointer-events-auto max-w-sm mx-auto h-[4.25rem] p-1.5 rounded-full">
      <ul class="relative h-full flex">
        <!-- sliding selection pill -->
        <li
          class="pill absolute inset-y-0 left-0 rounded-full bg-[var(--tab-pill)]"
          :style="{ width: `${100 / tabs.length}%`, transform: `translateX(${activeIndex * 100}%)` }"
          aria-hidden="true"
        />
        <li v-for="(t, i) in tabs" :key="t.to" class="relative flex-1">
          <NuxtLink
            :to="t.to"
            :aria-current="i === activeIndex ? 'page' : undefined"
            class="h-full rounded-full flex flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-semibold transition-colors duration-300"
            :class="i === activeIndex ? 'text-[var(--tab-active)]' : 'text-[var(--ui-text)] active:opacity-60'"
          >
            <UIcon :name="t.icon" class="size-[1.625rem]" />
            {{ t.label }}
          </NuxtLink>
        </li>
      </ul>
    </div>
  </nav>
</template>

<style scoped>
.tabbar {
  background: var(--tab-glass);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  backdrop-filter: blur(24px) saturate(180%);
  border: 0.5px solid var(--tab-edge);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.06);
}
/* Slight overshoot, like the iOS 26 tab bar selection */
.pill {
  transition: transform 0.42s cubic-bezier(0.34, 1.32, 0.5, 1);
  will-change: transform;
}
@media (prefers-reduced-transparency: reduce) {
  .tabbar { background: var(--ui-bg-muted); -webkit-backdrop-filter: none; backdrop-filter: none; }
}
</style>

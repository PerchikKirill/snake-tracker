<script setup lang="ts">
const store = useSnakeStore()
const growth = computed(() => growthStats(store.measurements.value))
const rows = computed(() => [
  { to: '/feedings', icon: 'i-ph-fork-knife-fill', color: 'var(--c-feed)', label: 'Кормления', value: String(store.feedings.value.length) },
  { to: '/sheds', icon: 'i-ph-sparkle-fill', color: 'var(--c-shed)', label: 'Линька', value: store.activeShed.value ? 'идёт' : String(store.sheds.value.length) },
  { to: '/growth', icon: 'i-ph-ruler-fill', color: 'var(--c-grow)', label: 'Рост', value: growth.value.current ? fmtCm(growth.value.current.lengthCm) : '—' }
])
</script>

<template>
  <div>
    <PageHeader title="Обзор" />

    <p class="ios-header mt-4">Категории</p>
    <div class="ios-list">
      <NuxtLink v-for="r in rows" :key="r.to" :to="r.to" class="ios-row has-icon">
        <UIcon :name="r.icon" class="size-[1.625rem] shrink-0 mx-0.5" :style="{ color: r.color }" />
        <span>{{ r.label }}</span>
        <span class="ml-auto text-muted tabular">{{ r.value }}</span>
        <UIcon name="i-ph-caret-right-bold" class="size-3.5 text-[var(--ui-bg-accented)] shrink-0" />
      </NuxtLink>
    </div>

    <p class="ios-header mt-7">Приложение</p>
    <div class="ios-list">
      <NuxtLink to="/settings" class="ios-row has-icon">
        <UIcon name="i-ph-gear-six-fill" class="size-[1.625rem] shrink-0 mx-0.5 text-[#8e8e93]" />
        <span>Настройки</span>
        <UIcon name="i-ph-caret-right-bold" class="size-3.5 text-[var(--ui-bg-accented)] shrink-0 ml-auto" />
      </NuxtLink>
      <NuxtLink to="/settings" class="ios-row has-icon">
        <UIcon name="i-ph-cloud-arrow-up-fill" class="size-[1.625rem] shrink-0 mx-0.5" style="color: var(--c-care)" />
        <span>Резервная копия</span>
        <span class="ml-auto text-muted">{{ store.backupState.value.lastExportAt ? fmtDate(store.backupState.value.lastExportAt) : 'нет' }}</span>
        <UIcon name="i-ph-caret-right-bold" class="size-3.5 text-[var(--ui-bg-accented)] shrink-0" />
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Shedding } from '~/utils/types'

const store = useSnakeStore()
const confirm = useConfirm()
const toast = useToast()
const open = ref(false)
const editing = ref<Shedding | null>(null)
const startOpen = ref(false)
const startDate = ref('')

function edit(s: Shedding) { editing.value = s; open.value = true }

async function remove(s: Shedding) {
  const active = !s.endDate
  if (await confirm.ask({
    title: active ? 'Отменить начатую линьку? Привязка измерений будет снята.' : 'Удалить запись о линьке? Привязка измерений будет снята.',
    confirmLabel: active ? 'Отменить линьку' : 'Удалить линьку',
    danger: true
  })) await store.removeShed(s.id)
}

function openStart() {
  startDate.value = toLocalInput(new Date())
  startOpen.value = true
}
async function start() {
  try {
    await store.startShed(fromLocalInput(startDate.value))
    startOpen.value = false
  } catch (e) {
    toast.add({ title: (e as Error).message, color: 'error' })
  }
}

const avg = computed(() => {
  const done = store.sheds.value.filter(s => s.endDate)
  return done.length >= 2 ? Math.round(done.reduce((a, s) => a + shedDurationDays(s), 0) / done.length) : null
})
</script>

<template>
  <div>
    <PageHeader title="Линька" :back="{ to: '/browse', label: 'Назад' }">
      <NavIconButton v-if="!store.activeShed.value" icon="i-ph-plus-bold" label="Началась линька" @click="openStart" />
    </PageHeader>

    <EmptyState v-if="!store.sheds.value.length" icon="i-ph-sparkle-fill" title="Линек пока не было" text="Отметьте начало, когда глаза помутнеют.">
      <UButton label="Началась линька" variant="soft" size="lg" @click="openStart" />
    </EmptyState>

    <template v-else>
      <div class="ios-list">
        <SwipeRow
          v-for="s in store.shedsSorted.value" :key="s.id" :action-label="s.endDate ? 'Удалить' : 'Отменить'"
          @open="edit(s)" @action="remove(s)"
        >
          <span class="size-2.5 rounded-full shrink-0" :class="s.endDate ? 'bg-[var(--ui-bg-accented)]' : 'bg-[var(--c-shed)]'" />
          <div class="min-w-0">
            <p>{{ fmtDate(s.startDate) }} – {{ s.endDate ? fmtDate(s.endDate) : 'идёт' }}</p>
            <p class="text-[0.9375rem] text-muted truncate">
              {{ daysWord(shedDurationDays(s, store.now.value)) }}<template v-if="s.plannedFeedingAtStart"> · план. кормление {{ fmtDate(s.plannedFeedingAtStart) }}</template><template v-if="s.notes"> · {{ s.notes }}</template>
            </p>
          </div>
        </SwipeRow>
      </div>
      <p class="ios-footer">
        <template v-if="store.activeShed.value">Линька идёт. Завершите её на экране «Сегодня». </template>
        <template v-if="avg !== null">В среднем линька длится {{ daysWord(avg) }}.</template>
      </p>
    </template>

    <ShedModal v-model:open="open" :shed="editing" />

    <AppSheet v-model:open="startOpen" title="Началась линька" done-label="Начать" :done-disabled="!startDate" @done="start">
      <div class="ios-list">
        <label class="ios-row">
          <span>Начало</span>
          <input v-model="startDate" type="datetime-local" class="ios-input ml-auto">
        </label>
      </div>
    </AppSheet>
  </div>
</template>

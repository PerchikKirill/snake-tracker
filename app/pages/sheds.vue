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
  const linked = store.measurements.value.filter(m => m.sheddingId === s.id).length
  const ok = await confirm.ask({
    title: s.endDate ? 'Удалить запись о линьке?' : 'Отменить начатую линьку?',
    description: `Начало: ${fmtDate(s.startDate)}.${linked ? ` Привязка будет снята с ${linked} измер.` : ''}`,
    confirmLabel: s.endDate ? 'Удалить' : 'Отменить линьку',
    danger: true
  })
  if (ok) await store.removeShed(s.id)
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
  if (done.length < 2) return null
  return Math.round(done.reduce((a, s) => a + shedDurationDays(s), 0) / done.length)
})
</script>

<template>
  <div class="space-y-3">
    <PageHeader title="Линька" :subtitle="avg !== null ? `В среднем ${daysWord(avg)}` : undefined">
      <UButton v-if="!store.activeShed.value" icon="i-lucide-plus" size="xl" aria-label="Начать линьку" @click="openStart" />
    </PageHeader>

    <UAlert
      v-if="store.activeShed.value" color="info" variant="subtle" icon="i-lucide-sparkles"
      title="Линька идёт"
      :description="`С ${fmtDate(store.activeShed.value.startDate)}. Завершите её на главном экране, когда змея сбросит кожу.`"
    />

    <EmptyState v-if="!store.sheds.value.length" icon="i-lucide-sparkles" text="Линек пока не было">
      <UButton label="Началась линька" icon="i-lucide-plus" @click="openStart" />
    </EmptyState>

    <ul v-else class="card divide-y divide-default overflow-hidden">
      <li v-for="s in store.shedsSorted.value" :key="s.id" class="flex items-center gap-3 p-4">
        <button class="flex-1 min-w-0 text-left" @click="edit(s)">
          <div class="flex items-center gap-2">
            <p class="font-semibold">{{ fmtDate(s.startDate) }} – {{ s.endDate ? fmtDate(s.endDate) : '…' }}</p>
            <UBadge v-if="!s.endDate" color="info" variant="soft">идёт</UBadge>
          </div>
          <p class="text-sm text-muted">
            {{ s.endDate ? 'Длилась' : 'Идёт' }} {{ daysWord(shedDurationDays(s, store.now.value)) }}
            <template v-if="s.plannedFeedingAtStart"> · план. кормление было {{ fmtDate(s.plannedFeedingAtStart) }}</template>
          </p>
          <p v-if="s.notes" class="text-sm text-muted truncate">{{ s.notes }}</p>
        </button>
        <UButton :icon="s.endDate ? 'i-lucide-trash-2' : 'i-lucide-undo-2'" color="neutral" variant="ghost" size="lg" :aria-label="s.endDate ? 'Удалить' : 'Отменить'" @click="remove(s)" />
      </li>
    </ul>

    <ShedModal v-model:open="open" :shed="editing" />

    <UModal v-model:open="startOpen" title="Началась линька">
      <template #body>
        <UFormField label="Дата и время начала">
          <UInput v-model="startDate" type="datetime-local" size="xl" class="w-full" />
        </UFormField>
      </template>
      <template #footer>
        <UButton size="xl" block color="info" label="Начать линьку" :disabled="!startDate" @click="start" />
      </template>
    </UModal>
  </div>
</template>

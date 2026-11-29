<script setup lang="ts">
import type { Feeding } from '~/utils/types'

const store = useSnakeStore()
const confirm = useConfirm()
const open = ref(false)
const editing = ref<Feeding | null>(null)

function add() { editing.value = null; open.value = true }
function edit(f: Feeding) { editing.value = f; open.value = true }
async function remove(f: Feeding) {
  if (await confirm.ask({ title: 'Удалить кормление?', description: `${fmtDateTime(f.date)}. Следующая дата будет пересчитана.`, confirmLabel: 'Удалить', danger: true })) {
    await store.removeFeeding(f.id)
  }
}

/** Interval since the previous feeding, for context. */
const gaps = computed(() => {
  const list = store.feedingsSorted.value
  return new Map(list.map((f, i) => [f.id, list[i + 1] ? dayDiff(list[i + 1]!.date, f.date) : null]))
})
</script>

<template>
  <div class="space-y-3">
    <PageHeader title="Кормления" :subtitle="`Интервал: ${daysWord(store.settings.value.feedingIntervalDays)}`">
      <UButton icon="i-lucide-plus" size="xl" aria-label="Добавить" @click="add" />
    </PageHeader>

    <EmptyState v-if="!store.feedings.value.length" icon="i-lucide-utensils" text="Кормлений пока нет">
      <UButton label="Добавить кормление" icon="i-lucide-plus" @click="add" />
    </EmptyState>

    <ul v-else class="card divide-y divide-default overflow-hidden">
      <li v-for="f in store.feedingsSorted.value" :key="f.id" class="flex items-center gap-3 p-4">
        <button class="flex-1 min-w-0 text-left" @click="edit(f)">
          <p class="font-semibold">{{ fmtDate(f.date) }} <span class="text-muted font-normal">· {{ fmtTime(f.date) }}</span></p>
          <p v-if="f.notes" class="text-sm text-muted truncate">{{ f.notes }}</p>
          <p v-if="gaps.get(f.id) !== null" class="text-xs text-dimmed">через {{ daysWord(gaps.get(f.id)!) }} после предыдущего</p>
        </button>
        <UButton icon="i-lucide-trash-2" color="neutral" variant="ghost" size="lg" aria-label="Удалить" @click="remove(f)" />
      </li>
    </ul>

    <FeedingModal v-model:open="open" :feeding="editing" />
  </div>
</template>

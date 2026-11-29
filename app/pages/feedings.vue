<script setup lang="ts">
import type { Feeding } from '~/utils/types'

const store = useSnakeStore()
const confirm = useConfirm()
const open = ref(false)
const editing = ref<Feeding | null>(null)

function add() { editing.value = null; open.value = true }
function edit(f: Feeding) { editing.value = f; open.value = true }
async function remove(f: Feeding) {
  if (await confirm.ask({ title: `Кормление ${fmtDateTime(f.date)} будет удалено. Следующая дата пересчитается.`, confirmLabel: 'Удалить кормление', danger: true })) {
    await store.removeFeeding(f.id)
  }
}

/** Days since the previous feeding. */
const gaps = computed(() => {
  const list = store.feedingsSorted.value
  return new Map(list.map((f, i) => [f.id, list[i + 1] ? dayDiff(list[i + 1]!.date, f.date) : null]))
})
</script>

<template>
  <div>
    <PageHeader title="Кормления" :back="{ to: '/browse', label: 'Назад' }">
      <NavIconButton icon="i-ph-plus-bold" label="Добавить кормление" @click="add" />
    </PageHeader>

    <EmptyState v-if="!store.feedings.value.length" icon="i-ph-fork-knife-fill" title="Нет кормлений" text="Отмеченные кормления появятся здесь.">
      <UButton label="Добавить кормление" variant="soft" size="lg" @click="add" />
    </EmptyState>

    <template v-else>
      <div class="ios-list">
        <SwipeRow v-for="f in store.feedingsSorted.value" :key="f.id" @open="edit(f)" @action="remove(f)">
          <div class="min-w-0">
            <p>{{ fmtDate(f.date) }}</p>
            <p class="text-[0.9375rem] text-muted truncate">
              {{ fmtTime(f.date) }}<template v-if="gaps.get(f.id) != null"> · через {{ daysWord(gaps.get(f.id)!) }}</template><template v-if="f.notes"> · {{ f.notes }}</template>
            </p>
          </div>
        </SwipeRow>
      </div>
      <p class="ios-footer">Интервал — {{ daysWord(store.settings.value.feedingIntervalDays) }}. Смахните влево, чтобы удалить.</p>
    </template>

    <FeedingModal v-model:open="open" :feeding="editing" />
  </div>
</template>

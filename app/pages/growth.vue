<script setup lang="ts">
import type { Measurement } from '~/utils/types'

const store = useSnakeStore()
const confirm = useConfirm()
const open = ref(false)
const editing = ref<Measurement | null>(null)

const stats = computed(() => growthStats(store.measurements.value))
const deltaMap = computed(() => deltas(store.measurements.value))
const shedById = computed(() => new Map(store.sheds.value.map(s => [s.id, s])))

function add() { editing.value = null; open.value = true }
function edit(m: Measurement) { editing.value = m; open.value = true }
async function remove(m: Measurement) {
  if (await confirm.ask({ title: 'Удалить измерение?', description: `${fmtDate(m.date)}: ${fmtCm(m.lengthCm)}`, confirmLabel: 'Удалить', danger: true })) {
    await store.removeMeasurement(m.id)
  }
}
</script>

<template>
  <div class="space-y-3">
    <PageHeader title="Рост">
      <UButton icon="i-lucide-plus" size="xl" aria-label="Записать длину" @click="add" />
    </PageHeader>

    <EmptyState v-if="!stats.count" icon="i-lucide-ruler" text="Измерений пока нет. Длина вводится только вручную.">
      <UButton label="Записать длину" icon="i-lucide-plus" @click="add" />
    </EmptyState>

    <template v-else>
      <section class="card p-4 grid grid-cols-2 gap-y-4 gap-x-3">
        <div>
          <p class="text-xs text-muted">Последняя измеренная длина</p>
          <p class="text-2xl font-bold tabular-nums">{{ fmtCm(stats.current!.lengthCm) }}</p>
          <p class="text-xs text-muted">{{ fmtDate(stats.current!.date) }}</p>
        </div>
        <div v-if="stats.previous">
          <p class="text-xs text-muted">Предыдущее измерение</p>
          <p class="text-2xl font-bold tabular-nums">{{ fmtCm(stats.previous.lengthCm) }}</p>
          <p class="text-xs" :class="stats.lastDelta! >= 0 ? 'text-success' : 'text-muted'">Прирост: {{ fmtDelta(stats.lastDelta!) }}</p>
        </div>
        <div v-if="stats.count >= 2">
          <p class="text-xs text-muted">Первая зафиксированная</p>
          <p class="font-semibold tabular-nums">{{ fmtCm(stats.first!.lengthCm) }}</p>
          <p class="text-xs text-muted">{{ fmtDate(stats.first!.date) }}</p>
        </div>
        <div v-if="stats.totalGain !== null">
          <p class="text-xs text-muted">Общий прирост</p>
          <p class="font-semibold tabular-nums">{{ fmtDelta(stats.totalGain) }}</p>
          <p class="text-xs text-muted">за {{ daysWord(stats.spanDays!) }}</p>
        </div>
        <div v-if="stats.avgPerMonth !== null" class="col-span-2">
          <p class="text-xs text-muted">Средний прирост за месяц</p>
          <p class="font-semibold tabular-nums">{{ fmtDelta(stats.avgPerMonth) }}</p>
        </div>
      </section>

      <section v-if="stats.count >= 2" class="card p-3">
        <GrowthChart :measurements="store.measurements.value" />
      </section>
      <p v-else class="text-sm text-muted px-1">График появится после второго измерения.</p>

      <h2 class="text-sm font-semibold text-muted uppercase tracking-wider px-1 pt-2">История измерений</h2>
      <ul class="card divide-y divide-default overflow-hidden">
        <li v-for="m in store.measurementsSorted.value" :key="m.id" class="flex items-center gap-3 p-4">
          <button class="flex-1 min-w-0 text-left" @click="edit(m)">
            <div class="flex items-center gap-2">
              <p class="font-semibold tabular-nums">{{ fmtCm(m.lengthCm) }}</p>
              <UBadge v-if="deltaMap.get(m.id) != null" variant="soft" :color="deltaMap.get(m.id)! >= 0 ? 'success' : 'neutral'">
                {{ fmtDelta(deltaMap.get(m.id)!) }}
              </UBadge>
            </div>
            <p class="text-sm text-muted">{{ fmtDate(m.date) }}</p>
            <p v-if="m.sheddingId && shedById.get(m.sheddingId)" class="text-xs text-info flex items-center gap-1">
              <UIcon name="i-lucide-link" class="size-3" />
              линька {{ fmtDate(shedById.get(m.sheddingId)!.startDate) }} – {{ shedById.get(m.sheddingId)!.endDate ? fmtDate(shedById.get(m.sheddingId)!.endDate!) : 'идёт' }}
            </p>
            <p v-if="m.notes" class="text-sm text-muted truncate">{{ m.notes }}</p>
          </button>
          <UButton icon="i-lucide-trash-2" color="neutral" variant="ghost" size="lg" aria-label="Удалить" @click="remove(m)" />
        </li>
      </ul>
      <p class="text-xs text-dimmed px-1">Измерение длины змеи имеет погрешность. Приложение не делает выводов о здоровье.</p>
    </template>

    <MeasurementModal v-model:open="open" :measurement="editing" />
  </div>
</template>

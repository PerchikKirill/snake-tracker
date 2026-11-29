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
  if (await confirm.ask({ title: `Измерение ${fmtCm(m.lengthCm)} от ${fmtDate(m.date)} будет удалено.`, confirmLabel: 'Удалить измерение', danger: true })) {
    await store.removeMeasurement(m.id)
  }
}
</script>

<template>
  <div>
    <PageHeader title="Рост" :back="{ to: '/browse', label: 'Назад' }">
      <NavIconButton icon="i-ph-plus-bold" label="Записать длину" @click="add" />
    </PageHeader>

    <EmptyState v-if="!stats.count" icon="i-ph-ruler-fill" title="Нет измерений" text="Длина вводится вручную, по вашим замерам.">
      <UButton label="Записать длину" variant="soft" size="lg" @click="add" />
    </EmptyState>

    <template v-else>
      <section class="ios-list p-4">
        <p class="text-[0.8125rem] text-muted">Последняя измеренная длина</p>
        <p class="text-[2.125rem] font-bold tabular leading-tight">{{ fmtCm(stats.current!.lengthCm) }}</p>
        <p class="text-[0.9375rem] text-muted">
          {{ fmtDate(stats.current!.date) }}<template v-if="stats.lastDelta !== null"> · <span :class="stats.lastDelta >= 0 ? 'text-primary' : ''">{{ fmtDelta(stats.lastDelta) }}</span> к предыдущему</template>
        </p>
        <div v-if="stats.count >= 2" class="mt-4 -mx-1">
          <GrowthChart :measurements="store.measurements.value" tone="grow" />
        </div>
      </section>
      <p v-if="stats.count < 2" class="ios-footer">График появится после второго измерения.</p>

      <section v-if="stats.count >= 2" class="mt-6">
        <div class="ios-list">
          <div class="ios-row"><span>Предыдущее</span><span class="ml-auto text-muted tabular">{{ fmtCm(stats.previous!.lengthCm) }}</span></div>
          <div class="ios-row"><span>Первое</span><span class="ml-auto text-muted tabular">{{ fmtCm(stats.first!.lengthCm) }}</span></div>
          <div class="ios-row"><span>Прирост за {{ daysWord(stats.spanDays!) }}</span><span class="ml-auto text-muted tabular">{{ fmtDelta(stats.totalGain!) }}</span></div>
          <div v-if="stats.avgPerMonth !== null" class="ios-row"><span>В среднем за месяц</span><span class="ml-auto text-muted tabular">{{ fmtDelta(stats.avgPerMonth) }}</span></div>
        </div>
      </section>

      <section class="mt-6">
        <p class="ios-header">Измерения</p>
        <div class="ios-list">
          <SwipeRow v-for="m in store.measurementsSorted.value" :key="m.id" @open="edit(m)" @action="remove(m)">
            <div class="min-w-0 flex-1">
              <p class="tabular">{{ fmtCm(m.lengthCm) }}<span v-if="deltaMap.get(m.id) != null" class="text-muted"> · {{ fmtDelta(deltaMap.get(m.id)!) }}</span></p>
              <p class="text-[0.9375rem] text-muted truncate">
                {{ fmtDate(m.date) }}<template v-if="m.sheddingId && shedById.get(m.sheddingId)"> · после линьки {{ fmtDate(shedById.get(m.sheddingId)!.startDate) }}</template><template v-if="m.notes"> · {{ m.notes }}</template>
              </p>
            </div>
          </SwipeRow>
        </div>
        <p class="ios-footer">У измерений длины есть погрешность. Приложение не делает выводов о здоровье.</p>
      </section>
    </template>

    <MeasurementModal v-model:open="open" :measurement="editing" />
  </div>
</template>

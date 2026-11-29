<script setup lang="ts">
import type { Feeding, Measurement, Shedding } from '~/utils/types'

const store = useSnakeStore()
const confirm = useConfirm()

type Kind = 'feeding' | 'shed-start' | 'shed-end' | 'measurement' | 'settings'
interface Item { key: string, kind: Kind, date: string, title: string, detail?: string, ref?: Feeding | Shedding | Measurement, eventId?: string }

const filter = ref<'all' | 'feeding' | 'shed' | 'measurement' | 'settings'>('all')
const filters = [
  { value: 'all', label: 'Все' },
  { value: 'feeding', label: 'Кормления' },
  { value: 'shed', label: 'Линька' },
  { value: 'measurement', label: 'Рост' },
  { value: 'settings', label: 'Настройки' }
] as const

const meta: Record<Kind, { icon: string, color: string }> = {
  'feeding': { icon: 'i-lucide-utensils', color: 'text-primary bg-primary/10' },
  'shed-start': { icon: 'i-lucide-sparkles', color: 'text-info bg-info/10' },
  'shed-end': { icon: 'i-lucide-circle-check', color: 'text-info bg-info/10' },
  'measurement': { icon: 'i-lucide-ruler', color: 'text-secondary bg-secondary/10' },
  'settings': { icon: 'i-lucide-settings', color: 'text-muted bg-elevated' }
}

const items = computed<Item[]>(() => {
  const out: Item[] = []
  for (const f of store.feedings.value) out.push({ key: `f${f.id}`, kind: 'feeding', date: f.date, title: 'Кормление', detail: f.notes, ref: f })
  for (const s of store.sheds.value) {
    out.push({ key: `ss${s.id}`, kind: 'shed-start', date: s.startDate, title: 'Началась линька', detail: s.notes, ref: s })
    if (s.endDate) out.push({ key: `se${s.id}`, kind: 'shed-end', date: s.endDate, title: 'Линька завершилась', detail: `Длительность ${daysWord(shedDurationDays(s))}`, ref: s })
  }
  const d = deltas(store.measurements.value)
  for (const m of store.measurements.value) {
    const delta = d.get(m.id)
    out.push({ key: `m${m.id}`, kind: 'measurement', date: m.date, title: `Длина ${fmtCm(m.lengthCm)}`, detail: [delta != null ? fmtDelta(delta) : '', m.notes].filter(Boolean).join(' · '), ref: m })
  }
  for (const e of store.events.value) out.push({ key: `e${e.id}`, kind: 'settings', date: e.date, title: e.description, eventId: e.id })
  return out
    .filter(i => filter.value === 'all' || (filter.value === 'shed' ? i.kind.startsWith('shed') : i.kind === filter.value))
    .sort((a, b) => parseDate(b.date).getTime() - parseDate(a.date).getTime())
})

/** Group by month for readability. */
const groups = computed(() => {
  const map = new Map<string, Item[]>()
  for (const i of items.value) {
    const d = parseDate(i.date)
    const k = d.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })
    if (!map.has(k)) map.set(k, [])
    map.get(k)!.push(i)
  }
  return [...map.entries()]
})

const showTime = (i: Item) => i.kind !== 'measurement'

const feedOpen = ref(false)
const shedOpen = ref(false)
const measureOpen = ref(false)
const feedRef = ref<Feeding | null>(null)
const shedRef = ref<Shedding | null>(null)
const measureRef = ref<Measurement | null>(null)

async function open(i: Item) {
  if (i.kind === 'feeding') { feedRef.value = i.ref as Feeding; feedOpen.value = true }
  else if (i.kind.startsWith('shed')) { shedRef.value = i.ref as Shedding; shedOpen.value = true }
  else if (i.kind === 'measurement') { measureRef.value = i.ref as Measurement; measureOpen.value = true }
  else if (i.eventId && await confirm.ask({ title: 'Удалить запись журнала?', description: i.title, confirmLabel: 'Удалить', danger: true })) {
    await store.removeEvent(i.eventId)
  }
}
</script>

<template>
  <div class="space-y-3">
    <PageHeader title="Журнал" />

    <div class="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1 no-scrollbar">
      <UButton
        v-for="f in filters" :key="f.value" :label="f.label" size="md" class="rounded-full shrink-0"
        :color="filter === f.value ? 'primary' : 'neutral'" :variant="filter === f.value ? 'solid' : 'soft'"
        @click="filter = f.value"
      />
    </div>

    <EmptyState v-if="!items.length" icon="i-lucide-notebook-text" text="Событий пока нет" />

    <section v-for="[month, list] in groups" :key="month" class="space-y-2">
      <h2 class="text-sm font-semibold text-muted uppercase tracking-wider px-1 pt-2">{{ month }}</h2>
      <ul class="card divide-y divide-default overflow-hidden">
        <li v-for="i in list" :key="i.key">
          <button class="w-full flex items-center gap-3 p-3.5 text-left" @click="open(i)">
            <div class="size-10 rounded-xl grid place-items-center shrink-0" :class="meta[i.kind].color">
              <UIcon :name="meta[i.kind].icon" class="size-5" />
            </div>
            <div class="flex-1 min-w-0">
              <p class="font-medium truncate">{{ i.title }}</p>
              <p class="text-xs text-muted truncate">
                {{ showTime(i) ? fmtDateTime(i.date) : fmtDate(i.date) }}<template v-if="i.detail"> · {{ i.detail }}</template>
              </p>
            </div>
            <UIcon :name="i.kind === 'settings' ? 'i-lucide-trash-2' : 'i-lucide-chevron-right'" class="size-4 text-dimmed" />
          </button>
        </li>
      </ul>
    </section>

    <FeedingModal v-model:open="feedOpen" :feeding="feedRef" />
    <ShedModal v-model:open="shedOpen" :shed="shedRef" />
    <MeasurementModal v-model:open="measureOpen" :measurement="measureRef" />
  </div>
</template>

<style scoped>
.no-scrollbar { scrollbar-width: none; }
.no-scrollbar::-webkit-scrollbar { display: none; }
</style>

<script setup lang="ts">
import type { Feeding, Measurement, Shedding } from '~/utils/types'

const store = useSnakeStore()
const confirm = useConfirm()

type Kind = 'feeding' | 'shed-start' | 'shed-end' | 'measurement' | 'settings'
interface Item { key: string, kind: Kind, date: string, title: string, detail?: string, ref?: Feeding | Shedding | Measurement, eventId?: string }

const filter = ref<'all' | 'feeding' | 'shed' | 'measurement' | 'settings'>('all')
const filters = [
  { value: 'all', label: 'Все' },
  { value: 'feeding', label: 'Корм' },
  { value: 'shed', label: 'Линька' },
  { value: 'measurement', label: 'Рост' },
  { value: 'settings', label: 'Прочее' }
] as const

const meta: Record<Kind, { icon: string, color: string }> = {
  'feeding': { icon: 'i-ph-fork-knife-fill', color: 'bg-[var(--c-feed)]' },
  'shed-start': { icon: 'i-ph-sparkle-fill', color: 'bg-[var(--c-shed)]' },
  'shed-end': { icon: 'i-ph-check-circle-fill', color: 'bg-[var(--c-shed)]' },
  'measurement': { icon: 'i-ph-ruler-fill', color: 'bg-[var(--c-grow)]' },
  'settings': { icon: 'i-ph-gear-six-fill', color: 'bg-[#8e8e93]' }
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
  else if (i.eventId && await confirm.ask({ title: `Удалить запись «${i.title}»?`, confirmLabel: 'Удалить запись', danger: true })) {
    await store.removeEvent(i.eventId)
  }
}
</script>

<template>
  <div>
    <PageHeader title="Журнал" />

    <!-- iOS segmented control: Nuxt UI Tabs (Reka) with its sliding indicator -->
    <UTabs
      v-model="filter"
      :items="filters.map(f => ({ label: f.label, value: f.value }))"
      :content="false"
      variant="pill"
      color="neutral"
      class="mb-5 w-full"
      :ui="{
        list: 'w-full p-0.5 rounded-[0.5625rem] bg-[var(--ui-bg-elevated)]',
        indicator: 'inset-y-0.5 rounded-[0.4375rem] bg-[var(--ui-bg-muted)] dark:bg-[#636366] shadow-[0_3px_8px_rgba(0,0,0,0.12),0_3px_1px_rgba(0,0,0,0.04)] duration-300 ease-[cubic-bezier(0.34,1.3,0.5,1)]',
        trigger: 'flex-1 justify-center min-h-8 px-1 text-[0.8125rem] font-medium rounded-[0.4375rem] data-[state=active]:text-[var(--ui-text)] data-[state=inactive]:text-[var(--ui-text-toned)]',
        label: 'truncate'
      }"
    />

    <EmptyState v-if="!items.length" icon="i-ph-notebook-fill" title="Событий пока нет" />

    <section v-for="[month, list] in groups" :key="month" class="mb-6">
      <p class="ios-header">{{ month }}</p>
      <div class="ios-list">
        <div v-for="i in list" :key="i.key">
          <button class="ios-row has-icon" @click="open(i)">
            <span class="ios-tile" :class="meta[i.kind].color"><UIcon :name="meta[i.kind].icon" class="size-[1.125rem]" /></span>
            <div class="flex-1 min-w-0">
              <p class="truncate">{{ i.title }}</p>
              <p class="text-[0.9375rem] text-muted truncate">
                {{ showTime(i) ? fmtDateTime(i.date) : fmtDate(i.date) }}<template v-if="i.detail"> · {{ i.detail }}</template>
              </p>
            </div>
            <UIcon v-if="i.kind !== 'settings'" name="i-lucide-chevron-right" class="size-4 text-[var(--ui-bg-accented)] shrink-0" />
          </button>
        </div>
      </div>
    </section>

    <FeedingModal v-model:open="feedOpen" :feeding="feedRef" />
    <ShedModal v-model:open="shedOpen" :shed="shedRef" />
    <MeasurementModal v-model:open="measureOpen" :measurement="measureRef" />
  </div>
</template>

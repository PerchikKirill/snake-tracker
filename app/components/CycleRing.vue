<script setup lang="ts">
/**
 * Signature element: the feeding cycle as a ring.
 * Green arc = days elapsed since the last feeding out of the interval,
 * blue arc = days of the cycle spent in shed.
 */
const props = withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })
const store = useSnakeStore()
const st = computed(() => store.status.value)
const interval = computed(() => store.settings.value.feedingIntervalDays)

const R = 86
const C = 2 * Math.PI * R
const clamp = (v: number) => Math.min(1, Math.max(0, v))

const elapsed = computed(() => st.value.lastFeeding ? dayDiff(st.value.lastFeeding.date, store.now.value) : 0)
const progress = computed(() => st.value.lastFeeding ? clamp(elapsed.value / interval.value) : 0)

/** Shed arc inside the current cycle (from shed start to its end or now). */
const shedArc = computed(() => {
  const last = st.value.lastFeeding
  const s = st.value.activeShed ?? st.value.postponingShed
  if (!last || !s) return null
  const from = clamp(dayDiff(last.date, s.startDate) / interval.value)
  const to = clamp(dayDiff(last.date, s.endDate ?? store.now.value) / interval.value)
  return to > from ? { from, len: Math.max(to - from, 0.02) } : null
})

const tone = computed(() => {
  switch (st.value.state) {
    case 'feed-now': return 'var(--c-feed)'
    case 'shed-ended': return '#ff9f0a'
    case 'shedding':
    case 'postponed': return 'var(--c-shed)'
    default: return 'var(--c-feed)'
  }
})

const center = computed(() => {
  const s = st.value
  const n = s.daysLeft ?? 0
  switch (s.state) {
    case 'no-data': return { big: '—', small: 'нет данных' }
    case 'soon': return { big: String(n), small: `${plural(n, 'день', 'дня', 'дней')} до кормления` }
    case 'feed-now': return { big: n === 0 ? 'Сегодня' : `+${-n}`, small: n === 0 ? 'день кормления' : `${plural(-n, 'день', 'дня', 'дней')} после плана` }
    case 'shedding': return { big: String(shedDurationDays(s.activeShed!, store.now.value) + 1), small: 'день линьки' }
    case 'postponed': return { big: 'Пауза', small: 'кормление отложено' }
    case 'shed-ended': return { big: 'Пора', small: 'линька завершилась' }
  }
})

const label = computed(() => `Цикл кормления: ${center.value.big} ${center.value.small}. Прошло ${daysWord(elapsed.value)} из ${interval.value}.`)
</script>

<template>
  <div v-if="props.compact" class="size-14" role="img" :aria-label="label">
    <svg viewBox="0 0 200 200" class="size-full -rotate-90">
      <circle cx="100" cy="100" :r="R" fill="none" stroke="var(--ring-track)" stroke-width="26" />
      <circle cx="100" cy="100" :r="R" fill="none" :stroke="tone" stroke-width="26" stroke-linecap="round" :stroke-dasharray="`${C * progress} ${C}`" />
      <circle v-if="shedArc" cx="100" cy="100" :r="R" fill="none" stroke="var(--c-shed)" stroke-width="26" stroke-linecap="round" :stroke-dasharray="`${C * shedArc.len} ${C}`" :stroke-dashoffset="-C * shedArc.from" />
    </svg>
  </div>
  <div v-else class="relative mx-auto size-[13.5rem]" role="img" :aria-label="label">
    <svg viewBox="0 0 200 200" class="size-full -rotate-90">
      <circle cx="100" cy="100" :r="R" fill="none" stroke="var(--ring-track)" stroke-width="16" />
      <circle
        cx="100" cy="100" :r="R" fill="none" :stroke="tone" stroke-width="16" stroke-linecap="round"
        :stroke-dasharray="`${C * progress} ${C}`" class="transition-[stroke-dasharray] duration-700 ease-out"
      />
      <circle
        v-if="shedArc" cx="100" cy="100" :r="R" fill="none" stroke="var(--c-shed)" stroke-width="16" stroke-linecap="round"
        :stroke-dasharray="`${C * shedArc.len} ${C}`" :stroke-dashoffset="-C * shedArc.from" opacity="0.9"
      />
    </svg>
    <div class="absolute inset-0 flex flex-col items-center justify-center text-center px-8">
      <span class="font-bold tabular leading-none" :class="center.big.length > 3 ? 'text-[2.25rem]' : 'text-[3.5rem]'">{{ center.big }}</span>
      <span class="text-[0.9375rem] text-muted mt-1.5 leading-tight">{{ center.small }}</span>
    </div>
  </div>
</template>

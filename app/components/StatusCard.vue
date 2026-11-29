<script setup lang="ts">
const store = useSnakeStore()
const st = computed(() => store.status.value)

const view = computed(() => {
  const s = st.value
  const n = s.daysLeft ?? 0
  switch (s.state) {
    case 'no-data':
      return { tone: 'neutral', icon: 'i-lucide-circle-help', title: 'Нет данных о кормлении', text: 'Отметьте последнее кормление — приложение посчитает следующее.' }
    case 'soon':
      return {
        tone: n === 1 ? 'warning' : 'primary', icon: 'i-lucide-calendar-clock', title: 'Скоро кормление',
        text: n === 1 ? 'Кормление завтра' : `Через ${daysWord(n)}`
      }
    case 'feed-now':
      return {
        tone: 'success', icon: 'i-lucide-utensils', title: 'Можно кормить',
        text: n === 0 ? 'Плановое кормление сегодня' : `Плановая дата прошла ${daysWord(-n)} назад`
      }
    case 'shedding':
      return { tone: 'info', icon: 'i-lucide-sparkles', title: 'В линьке', text: `Идёт ${daysWord(shedDurationDays(s.activeShed!, store.now.value))}. Не кормите до окончания линьки.` }
    case 'postponed':
      return { tone: 'secondary', icon: 'i-lucide-pause-circle', title: 'Кормление отложено из-за линьки', text: `Плановая дата (${fmtDate(s.nextDate!)}) пришлась на линьку. Кормить после её окончания.` }
    case 'shed-ended':
      return { tone: 'warning', icon: 'i-lucide-bell-ring', title: 'Линька завершилась', text: 'Плановое кормление отложено. Отметьте кормление, когда покормите змею.' }
  }
})

const toneClass: Record<string, string> = {
  neutral: 'from-stone-500/15 text-default',
  primary: 'from-primary/20',
  success: 'from-success/25',
  warning: 'from-warning/25',
  info: 'from-info/20',
  secondary: 'from-secondary/25'
}
const iconClass: Record<string, string> = {
  neutral: 'text-muted', primary: 'text-primary', success: 'text-success', warning: 'text-warning', info: 'text-info', secondary: 'text-secondary'
}
</script>

<template>
  <section class="card overflow-hidden">
    <div class="bg-gradient-to-br to-transparent p-5" :class="toneClass[view.tone]">
      <div class="flex items-start gap-3">
        <div class="rounded-2xl bg-default/70 p-2.5 shrink-0">
          <UIcon :name="view.icon" class="size-7" :class="iconClass[view.tone]" />
        </div>
        <div class="min-w-0">
          <p class="text-xs uppercase tracking-wider text-muted font-semibold">Статус</p>
          <h2 class="text-xl font-bold leading-tight">{{ view.title }}</h2>
          <p class="text-sm text-muted mt-1">{{ view.text }}</p>
        </div>
      </div>

      <div v-if="st.state !== 'shedding' && st.state !== 'postponed' && st.daysLeft !== null && st.daysLeft > 0" class="mt-4 flex items-baseline gap-2">
        <span class="text-5xl font-bold tabular-nums">{{ st.daysLeft }}</span>
        <span class="text-muted">{{ plural(st.daysLeft, 'день', 'дня', 'дней') }} до кормления</span>
      </div>
    </div>

    <dl class="grid grid-cols-2 divide-x divide-default border-t border-default">
      <div class="p-4">
        <dt class="text-xs text-muted">Последнее кормление</dt>
        <dd class="font-semibold mt-0.5">{{ st.lastFeeding ? fmtDate(st.lastFeeding.date) : '—' }}</dd>
        <dd v-if="st.lastFeeding" class="text-xs text-muted">{{ fmtTime(st.lastFeeding.date) }}</dd>
      </div>
      <div class="p-4">
        <dt class="text-xs text-muted">{{ st.state === 'postponed' || st.state === 'shed-ended' ? 'Плановое (отложено)' : 'Следующее по плану' }}</dt>
        <dd class="font-semibold mt-0.5" :class="{ 'line-through decoration-1 text-muted': st.state === 'postponed' || st.state === 'shed-ended' }">
          {{ st.nextDate ? fmtDate(st.nextDate) : '—' }}
        </dd>
        <dd v-if="st.nextDate" class="text-xs text-muted">интервал {{ daysWord(store.settings.value.feedingIntervalDays) }}</dd>
      </div>
    </dl>
  </section>
</template>

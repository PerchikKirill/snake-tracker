<script setup lang="ts">
const store = useSnakeStore()
const toast = useToast()
const confirm = useConfirm()

const feedOpen = ref(false)
const measureOpen = ref(false)
const shedSheet = ref<'start' | 'end' | null>(null)
const shedDate = ref('')
const nameOpen = ref(false)
const nameDraft = ref('')

const st = computed(() => store.status.value)
const shedding = computed(() => !!store.activeShed.value)
const growth = computed(() => growthStats(store.measurements.value))
const prefs = computed(() => store.settings.value.reminderPreferences)
const interval = computed(() => store.settings.value.feedingIntervalDays)

// ----- Feeding card
const feed = computed(() => {
  const s = st.value
  const n = s.daysLeft ?? 0
  switch (s.state) {
    case 'no-data': return { meta: undefined, big: 'Нет данных', unit: '', sub: 'Отметьте последнее кормление' }
    case 'soon': return { meta: fmtDate(s.nextDate!), big: String(n), unit: plural(n, 'день', 'дня', 'дней'), sub: 'до кормления' }
    case 'feed-now': return { meta: n === 0 ? 'Сегодня' : fmtDate(s.nextDate!), big: 'Можно кормить', unit: '', sub: n === 0 ? 'плановый день' : `план был ${daysWord(-n)} назад` }
    case 'shedding': return { meta: fmtDate(s.nextDate!), big: 'В линьке', unit: '', sub: 'не кормите до окончания' }
    case 'postponed': return { meta: 'Отложено', big: 'Пауза', unit: '', sub: 'кормление отложено из‑за линьки' }
    case 'shed-ended': return { meta: 'Отложено', big: 'Линька завершилась', unit: '', sub: 'отметьте кормление, когда покормите' }
  }
})

// ----- Shed card
const doneSheds = computed(() => store.shedsSorted.value.filter(s => s.endDate))
const shed = computed(() => {
  const a = store.activeShed.value
  if (a) return { meta: `с ${fmtDate(a.startDate)}`, big: String(shedDurationDays(a, store.now.value) + 1), unit: '-й день', sub: 'линька идёт' }
  const last = doneSheds.value[0]
  if (!last) return { meta: undefined, big: 'Не было', unit: '', sub: 'отметьте начало линьки' }
  const ago = dayDiff(last.endDate!, store.now.value)
  return { meta: fmtDate(last.endDate!), big: String(ago), unit: plural(ago, 'день', 'дня', 'дней'), sub: 'с последней линьки' }
})
const shedBars = computed(() => doneSheds.value.slice(0, 6).reverse().map(s => shedDurationDays(s)))

// ----- Growth card
const growthBars = computed(() => {
  const list = sortMeasurements(store.measurements.value).slice(-6).map(m => m.lengthCm)
  if (list.length < 2) return []
  const base = Math.min(...list) * 0.92
  return list.map(v => v - base)
})

// ----- Backup card
const backupDays = computed(() => daysSinceExport(store.backupState.value, store.now.value))

// ----- Highlights (facts only, no health conclusions)
const feedGaps = computed(() => {
  const asc = [...store.feedingsSorted.value].reverse()
  const gaps = asc.slice(1).map((f, i) => ({ days: dayDiff(asc[i]!.date, f.date), date: f.date }))
  return gaps.slice(-7)
})
const feedAvg = computed(() => feedGaps.value.length ? Math.round(feedGaps.value.reduce((a, g) => a + g.days, 0) / feedGaps.value.length) : null)
const shedAvg = computed(() => doneSheds.value.length >= 2 ? Math.round(doneSheds.value.slice(0, 6).reduce((a, s) => a + shedDurationDays(s), 0) / Math.min(6, doneSheds.value.length)) : null)
const shortDate = (d: string) => parseDate(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'numeric' })

/** In-app reminders while the app is open (never during a shed). */
const reminder = computed(() => {
  const s = st.value
  if (s.state === 'soon' && s.daysLeft === 1 && prefs.value.dayBefore) return 'Завтра плановое кормление'
  if (s.state === 'feed-now' && s.daysLeft === 0 && prefs.value.dayOf) return 'Сегодня день кормления'
  return null
})

function openName() {
  nameDraft.value = store.pet.value.name
  nameOpen.value = true
}
async function saveName() {
  if (!nameDraft.value.trim()) return
  await store.renamePet(nameDraft.value)
  nameOpen.value = false
}

async function onFeed() {
  if (shedding.value && !await confirm.ask({ title: 'Змея в линьке. Обычно в это время не кормят.', confirmLabel: 'Всё равно записать' })) return
  feedOpen.value = true
}

function openShed(kind: 'start' | 'end') {
  shedDate.value = toLocalInput(new Date())
  shedSheet.value = kind
}
const shedOpen = computed({ get: () => shedSheet.value !== null, set: (v) => { if (!v) shedSheet.value = null } })

async function submitShed() {
  try {
    if (shedSheet.value === 'start') {
      await store.startShed(fromLocalInput(shedDate.value))
      toast.add({ title: 'Линька началась', description: 'Напоминания о кормлении приостановлены.', color: 'info' })
    } else {
      await store.endShed(fromLocalInput(shedDate.value))
      const s = store.status.value
      // "After shed" reminder setting controls this notice
      if (prefs.value.shedEnded) toast.add(s.state === 'shed-ended'
        ? { title: 'Линька завершилась', description: 'Плановое кормление отложено. Отметьте кормление, когда покормите змею.', color: 'warning', duration: 8000 }
        : { title: 'Линька завершилась', description: s.nextDate ? `График сохранён: кормление ${fmtDate(s.nextDate)}.` : undefined, color: 'success' })
    }
    shedSheet.value = null
  } catch (e) {
    toast.add({ title: (e as Error).message, color: 'error' })
  }
}

const calendar = useCalendar()

/** After a feeding: offer to put the next one into Calendar (real iOS alerts while the app is closed). */
function onFed() {
  const next = store.status.value.nextDate
  toast.add({
    title: 'Кормление записано',
    description: next ? `Следующее — ${fmtDate(next)}. Добавить напоминание в Календарь?` : undefined,
    color: 'success',
    duration: 10000,
    actions: calendar.available.value
      ? [{ label: 'В Календарь', icon: 'i-ph-calendar-plus-fill', color: 'primary', variant: 'solid', onClick: () => calendar.addNextFeeding() }]
      : undefined
  })
}
</script>

<template>
  <div class="relative">

    <PageHeader title="Сводка" />

    <div class="relative">
      <div class="flex items-baseline justify-between px-1 mt-4 mb-3">
        <h2 class="text-[1.375rem] font-bold truncate">{{ store.pet.value.name }}</h2>
        <button class="text-primary text-[1.0625rem] min-h-11 pl-3 active:opacity-50" @click="openName">Изменить</button>
      </div>

      <div v-if="reminder" class="h-card mb-3 !py-3 flex items-center gap-2.5">
        <UIcon name="i-ph-bell-fill" class="size-5 text-[#ff9f0a]" />
        <span class="font-semibold">{{ reminder }}</span>
      </div>

      <div class="space-y-3">
        <!-- Feeding -->
        <HCard icon="i-ph-fork-knife-fill" label="Кормление" color="var(--c-feed)" :meta="feed.meta" to="/feedings">
          <p>
            <span class="big-num" :class="{ '!text-[1.625rem]': feed.big.length > 4 }">{{ feed.big }}</span><span v-if="feed.unit" class="big-unit">{{ feed.unit }}</span>
          </p>
          <p class="text-[0.9375rem] text-muted mt-0.5">{{ feed.sub }}</p>
          <template #viz><CycleRing compact /></template>
          <template #action>
            <button class="pill-btn" :class="shedding ? 'pill-tint' : 'pill-fill'" style="--pill-c: var(--c-feed)" @click="onFeed">
              <UIcon name="i-ph-fork-knife-fill" class="size-5" /> Покормил
            </button>
          </template>
        </HCard>

        <!-- Shed -->
        <HCard icon="i-ph-sparkle-fill" label="Линька" color="var(--c-shed)" :meta="shed.meta" to="/sheds">
          <p><span class="big-num">{{ shed.big }}</span><span v-if="shed.unit" class="big-unit">{{ shed.unit }}</span></p>
          <p class="text-[0.9375rem] text-muted mt-0.5">{{ shed.sub }}</p>
          <template v-if="shedBars.length >= 2" #viz><MiniBars :values="shedBars" color="var(--c-shed)" /></template>
          <template #action>
            <button class="pill-btn pill-tint" style="--pill-c: var(--c-shed)" @click="openShed(shedding ? 'end' : 'start')">
              {{ shedding ? 'Линька завершилась' : 'Началась линька' }}
            </button>
          </template>
        </HCard>

        <!-- Growth -->
        <HCard icon="i-ph-ruler-fill" label="Длина" color="var(--c-grow)" :meta="growth.current ? fmtDate(growth.current.date) : undefined" to="/growth">
          <template v-if="growth.current">
            <p><span class="big-num">{{ fmtCm(growth.current.lengthCm).replace(' см', '') }}</span><span class="big-unit">см</span></p>
            <p class="text-[0.9375rem] text-muted mt-0.5">{{ growth.lastDelta !== null ? `${fmtDelta(growth.lastDelta)} к предыдущему` : 'первое измерение' }}</p>
          </template>
          <template v-else>
            <p class="big-num">Нет данных</p>
            <p class="text-[0.9375rem] text-muted mt-0.5">длина вводится вручную</p>
          </template>
          <template v-if="growthBars.length" #viz><MiniBars :values="growthBars" color="var(--c-grow)" /></template>
          <template #action>
            <button class="pill-btn pill-tint" style="--pill-c: var(--c-grow)" @click="measureOpen = true">Записать длину</button>
          </template>
        </HCard>

        <!-- Backup -->
        <HCard icon="i-ph-cloud-arrow-up-fill" label="Резервная копия" color="var(--c-care)" to="/settings" :meta="store.backupState.value.lastExportAt ? fmtDate(store.backupState.value.lastExportAt) : undefined">
          <p v-if="backupDays !== null"><span class="big-num">{{ backupDays }}</span><span class="big-unit">{{ plural(backupDays, 'день', 'дня', 'дней') }} назад</span></p>
          <p v-else class="big-num !text-[1.625rem]">Не создавалась</p>
          <p class="text-[0.9375rem] text-muted mt-0.5">раз в месяц — в Telegram</p>
        </HCard>
      </div>

      <!-- Highlights -->
      <template v-if="feedGaps.length >= 2 || growth.count >= 2 || shedAvg !== null">
        <h2 class="h-section">Подборки</h2>
        <div class="space-y-3">
          <NuxtLink v-if="feedGaps.length >= 2" to="/feedings" class="h-card">
            <div class="flex items-center gap-1.5">
              <UIcon name="i-ph-fork-knife-fill" class="size-[1.125rem]" style="color: var(--c-feed)" />
              <span class="font-semibold text-[0.9375rem]" style="color: var(--c-feed)">Кормление</span>
              <UIcon name="i-ph-caret-right-bold" class="size-3.5 text-[var(--ui-bg-accented)] ml-auto" />
            </div>
            <p class="text-[1.1875rem] font-semibold leading-snug mt-2">
              В среднем {{ store.pet.value.name }} ест раз в {{ daysWord(feedAvg!) }}, по плану — раз в {{ interval }}.
            </p>
            <div class="border-t-[0.5px] border-[var(--ui-border)] my-4" />
            <div class="flex items-end justify-between gap-4">
              <div>
                <p class="text-[0.9375rem] font-semibold text-muted">Интервал</p>
                <p><span class="big-num">{{ feedAvg }}</span><span class="big-unit">дн.</span></p>
              </div>
              <MiniBars :values="feedGaps.map(g => g.days)" :labels="feedGaps.map(g => shortDate(g.date))" :ref-value="interval" color="var(--c-feed)" :width="210" :height="120" />
            </div>
          </NuxtLink>

          <NuxtLink v-if="growth.count >= 2" to="/growth" class="h-card">
            <div class="flex items-center gap-1.5">
              <UIcon name="i-ph-ruler-fill" class="size-[1.125rem]" style="color: var(--c-grow)" />
              <span class="font-semibold text-[0.9375rem]" style="color: var(--c-grow)">Длина</span>
              <UIcon name="i-ph-caret-right-bold" class="size-3.5 text-[var(--ui-bg-accented)] ml-auto" />
            </div>
            <p class="text-[1.1875rem] font-semibold leading-snug mt-2">
              За {{ daysWord(growth.spanDays!) }} длина изменилась на {{ fmtDelta(growth.totalGain!) }}.
            </p>
            <div class="border-t-[0.5px] border-[var(--ui-border)] my-4" />
            <div class="grid grid-cols-2 gap-3 mb-2">
              <div>
                <p class="text-[0.9375rem] font-semibold" style="color: var(--c-grow)">● Сейчас</p>
                <p><span class="big-num" style="color: var(--c-grow)">{{ fmtCm(growth.current!.lengthCm).replace(' см', '') }}</span><span class="big-unit" style="color: var(--c-grow)">см</span></p>
              </div>
              <div>
                <p class="text-[0.9375rem] font-semibold text-muted">● Первое</p>
                <p><span class="big-num text-muted">{{ fmtCm(growth.first!.lengthCm).replace(' см', '') }}</span><span class="big-unit">см</span></p>
              </div>
            </div>
            <GrowthChart :measurements="store.measurements.value" tone="grow" />
          </NuxtLink>

          <NuxtLink v-if="shedAvg !== null" to="/sheds" class="h-card">
            <div class="flex items-center gap-1.5">
              <UIcon name="i-ph-sparkle-fill" class="size-[1.125rem]" style="color: var(--c-shed)" />
              <span class="font-semibold text-[0.9375rem]" style="color: var(--c-shed)">Линька</span>
              <UIcon name="i-ph-caret-right-bold" class="size-3.5 text-[var(--ui-bg-accented)] ml-auto" />
            </div>
            <p class="text-[1.1875rem] font-semibold leading-snug mt-2">Последние линьки длились в среднем {{ daysWord(shedAvg) }}.</p>
            <div class="border-t-[0.5px] border-[var(--ui-border)] my-4" />
            <MiniBars
              :values="shedBars" :labels="doneSheds.slice(0, 6).reverse().map(s => shortDate(s.startDate))"
              :ref-value="shedAvg" color="var(--c-shed)" :width="300" :height="110"
            />
          </NuxtLink>
        </div>
      </template>
    </div>

    <FeedingModal v-model:open="feedOpen" @saved="onFed" />
    <MeasurementModal v-model:open="measureOpen" />

    <AppSheet
      v-model:open="shedOpen"
      :title="shedSheet === 'end' ? 'Линька завершилась' : 'Началась линька'"
      :done-label="shedSheet === 'end' ? 'Завершить' : 'Начать'"
      :done-disabled="!shedDate"
      @done="submitShed"
    >
      <section>
        <div class="ios-list">
          <label class="ios-row">
            <span>{{ shedSheet === 'end' ? 'Окончание' : 'Начало' }}</span>
            <input v-model="shedDate" type="datetime-local" class="ios-input ml-auto">
          </label>
        </div>
        <p class="ios-footer">
          {{ shedSheet === 'end' ? 'Кормление не будет записано автоматически — отметьте его, когда покормите.' : 'Пока идёт линька, напоминания о кормлении не показываются.' }}
        </p>
      </section>
    </AppSheet>

    <AppSheet v-model:open="nameOpen" title="Имя питомца" :done-disabled="!nameDraft.trim()" @done="saveName">
      <div class="ios-list">
        <label class="ios-row">
          <input v-model="nameDraft" maxlength="40" class="w-full bg-transparent outline-none text-[1.0625rem]" aria-label="Имя" @keydown.enter="saveName">
        </label>
      </div>
    </AppSheet>
  </div>
</template>

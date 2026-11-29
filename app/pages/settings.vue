<script setup lang="ts">
import type { BackupData } from '~/utils/backup'

const store = useSnakeStore()
const confirm = useConfirm()
const toast = useToast()

// iOS settings apply immediately; the stepper is debounced so one change = one journal entry
const interval = ref(store.settings.value.feedingIntervalDays)
let intervalTimer: ReturnType<typeof setTimeout> | undefined
function stepInterval(d: number) {
  interval.value = Math.min(90, Math.max(1, interval.value + d))
  clearTimeout(intervalTimer)
  intervalTimer = setTimeout(() => {
    if (interval.value !== store.settings.value.feedingIntervalDays) store.updateSettings({ feedingIntervalDays: interval.value })
  }, 900)
}
onBeforeUnmount(() => {
  clearTimeout(intervalTimer)
  if (interval.value !== store.settings.value.feedingIntervalDays) store.updateSettings({ feedingIntervalDays: interval.value })
})

const prefs = computed(() => store.settings.value.reminderPreferences)
function setPref(k: keyof typeof prefs.value, v: boolean) {
  store.updateSettings({ reminderPreferences: { ...prefs.value, [k]: v } })
}


// ----- calendar reminder (.ics) — works when the app is closed, via iOS Calendar
const next = computed(() => store.status.value.nextDate)
function addToCalendar() {
  if (!next.value) return
  shareFile(`feeding-${toDateInput(next.value)}.ics`, 'text/calendar', feedingIcs(store.pet.value.name, next.value, prefs.value.dayBefore, prefs.value.dayOf))
}

// ----- backup
const exporting = ref(false)
const shareSupported = ref(false)
onMounted(() => { shareSupported.value = canShareFiles() })
const lastExport = computed(() => store.backupState.value.lastExportAt)
const sinceExport = computed(() => daysSinceExport(store.backupState.value, store.now.value))
async function exportJson() {
  exporting.value = true
  try {
    const r = await store.exportBackup()
    if (r === 'downloaded') toast.add({ title: 'Файл скачан', color: 'success', icon: 'i-lucide-check' })
  } catch (e) {
    toast.add({ title: 'Экспорт не удался', description: (e as Error).message, color: 'error' })
  } finally {
    exporting.value = false
  }
}

const fileInput = ref<HTMLInputElement>()
async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  let data: BackupData
  try {
    data = store.parseBackup(await file.text())
  } catch (err) {
    toast.add({ title: 'Импорт невозможен', description: (err as Error).message, color: 'error', icon: 'i-lucide-triangle-alert' })
    return
  }
  const ok = await confirm.ask({
    title: `Заменить все данные копией «${data.pet.name}»?`,
    description: `В копии ${data.feedings.length} кормл., ${data.sheds.length} линек, ${data.measurements.length} измер. Текущие данные будут удалены.`,
    confirmLabel: 'Заменить данные',
    danger: true
  })
  if (!ok) return
  await store.importData(data)
  interval.value = store.settings.value.feedingIntervalDays
  toast.add({ title: 'Данные восстановлены', color: 'success', icon: 'i-lucide-check' })
}

async function wipe() {
  const ok = await confirm.ask({ title: 'Все кормления, линьки, измерения и журнал будут удалены с устройства. Это нельзя отменить.', confirmLabel: 'Удалить все данные', danger: true })
  if (!ok) return
  await store.wipe()
  interval.value = store.settings.value.feedingIntervalDays
  toast.add({ title: 'Данные удалены', color: 'neutral' })
}

const standalone = ref(false)
onMounted(() => {
  standalone.value = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
})
</script>

<template>
  <div>
    <PageHeader title="Настройки" :back="{ to: '/browse', label: 'Назад' }" />

    <section class="mb-6">
      <p class="ios-header">Кормление</p>
      <div class="ios-list">
        <div class="ios-row">
          <span>Интервал</span>
          <span class="ml-auto text-muted tabular">{{ daysWord(interval) }}</span>
          <div class="flex rounded-[0.5rem] bg-[var(--ui-bg-elevated)] overflow-hidden">
            <button class="w-12 h-8 grid place-items-center active:bg-[var(--ui-bg-accented)] disabled:opacity-35" :disabled="interval <= 1" aria-label="Уменьшить интервал" @click="stepInterval(-1)">
              <UIcon name="i-lucide-minus" class="size-4" />
            </button>
            <span class="w-px my-1.5 bg-[var(--ui-border)]" />
            <button class="w-12 h-8 grid place-items-center active:bg-[var(--ui-bg-accented)] disabled:opacity-35" :disabled="interval >= 90" aria-label="Увеличить интервал" @click="stepInterval(1)">
              <UIcon name="i-ph-plus-bold" class="size-4" />
            </button>
          </div>
        </div>
      </div>
      <p class="ios-footer">Следующая дата = последнее фактическое кормление + интервал.</p>
    </section>

    <section class="mb-6">
      <p class="ios-header">Напоминания в приложении</p>
      <div class="ios-list">
        <label class="ios-row"><span>За день до кормления</span><USwitch class="ml-auto" :model-value="prefs.dayBefore" size="xl" @update:model-value="setPref('dayBefore', $event)" /></label>
        <label class="ios-row"><span>В день кормления</span><USwitch class="ml-auto" :model-value="prefs.dayOf" size="xl" @update:model-value="setPref('dayOf', $event)" /></label>
        <label class="ios-row"><span>После линьки</span><USwitch class="ml-auto" :model-value="prefs.shedEnded" size="xl" @update:model-value="setPref('shedEnded', $event)" /></label>
      </div>
      <p class="ios-footer">Показываются, пока приложение открыто. Во время линьки напоминаний о кормлении нет.</p>
    </section>

    <section class="mb-6">
      <div class="ios-list">
        <button
          class="ios-row has-icon"
          :disabled="!next || store.status.value.state === 'shedding' || store.status.value.state === 'postponed'"
          @click="addToCalendar"
        >
          <span class="ios-tile bg-[#ff3b30]"><UIcon name="i-ph-calendar-plus-fill" class="size-[1.125rem]" /></span>
          <span class="text-primary" :class="{ 'opacity-40': !next }">В Календарь</span>
          <span class="ml-auto text-muted whitespace-nowrap">{{ next ? fmtDate(next) : "—" }}</span>
        </button>
      </div>
      <p class="ios-footer">
        Push-уведомления при закрытом приложении на iOS требуют сервера, поэтому их нет.
        Событие в Календаре напомнит накануне и в день кормления.
      </p>
    </section>

    <section class="mb-6">
      <p class="ios-header">Резервная копия</p>
      <div class="ios-list">
        <button class="ios-row has-icon" :disabled="exporting" @click="exportJson">
          <span class="ios-tile bg-[#0a84ff]"><UIcon :name="shareSupported ? 'i-ph-paper-plane-tilt-fill' : 'i-ph-download-simple-fill'" class="size-[1.125rem]" /></span>
          <span class="text-primary">{{ shareSupported ? 'Отправить копию' : 'Скачать копию' }}</span>
          <UIcon v-if="exporting" name="i-lucide-loader-circle" class="size-4 animate-spin ml-auto text-muted" />
        </button>
        <button class="ios-row has-icon" @click="fileInput?.click()">
          <span class="ios-tile bg-[#8e8e93]"><UIcon name="i-ph-upload-simple-fill" class="size-[1.125rem]" /></span>
          <span class="text-primary">Восстановить из файла</span>
        </button>
      </div>
      <p class="ios-footer" :class="{ '!text-[#c93400] dark:!text-[#ff9f0a]': !lastExport || store.backupDue.value }">
        {{ lastExport ? `Последняя копия: ${fmtDateTime(lastExport)}${sinceExport ? ` (${daysWord(sinceExport)} назад)` : ''}.` : 'Копия ещё не создавалась.' }}
        Данные есть только на этом iPhone — раз в месяц приложение попросит сохранить копию.
        <template v-if="shareSupported">Выберите Telegram → «Избранное».</template>
      </p>
      <input ref="fileInput" type="file" accept="application/json,.json" class="hidden" @change="onFile">
    </section>

    <section class="mb-6">
      <div class="ios-list">
        <div class="ios-row"><span>Установка</span><span class="ml-auto text-muted text-right">{{ standalone ? 'На экране «Домой»' : 'В браузере' }}</span></div>
        <div class="ios-row"><span>Тема</span><span class="ml-auto text-muted">Как в системе</span></div>
      </div>
      <p class="ios-footer">
        <template v-if="!standalone">Для установки: «Поделиться» → «На экран Домой». </template>Работает без интернета. Данные никуда не отправляются.
      </p>
    </section>

    <div class="ios-list mb-6">
      <button class="ios-row justify-center text-[var(--destructive)]" @click="wipe">Удалить все данные</button>
    </div>
  </div>
</template>

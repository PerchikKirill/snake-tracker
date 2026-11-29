<script setup lang="ts">
import type { BackupData } from '~/utils/backup'

const store = useSnakeStore()
const confirm = useConfirm()
const toast = useToast()

const interval = ref(store.settings.value.feedingIntervalDays)
const intervalValid = computed(() => Number.isInteger(interval.value) && interval.value >= 1 && interval.value <= 90)
async function saveInterval() {
  if (!intervalValid.value) return
  await store.updateSettings({ feedingIntervalDays: interval.value })
  toast.add({ title: 'Интервал сохранён', description: `Следующее кормление считается как последнее + ${daysWord(interval.value)}`, color: 'success', icon: 'i-lucide-check' })
}

const prefs = computed(() => store.settings.value.reminderPreferences)
function setPref(k: keyof typeof prefs.value, v: boolean) {
  store.updateSettings({ reminderPreferences: { ...prefs.value, [k]: v } })
}

const themeItems = [
  { label: 'Как в системе', value: 'system', icon: 'i-lucide-monitor' },
  { label: 'Светлая', value: 'light', icon: 'i-lucide-sun' },
  { label: 'Тёмная', value: 'dark', icon: 'i-lucide-moon' }
]
const theme = computed({
  get: () => store.settings.value.theme,
  set: v => store.updateSettings({ theme: v })
})

// ----- calendar reminder (.ics) — works when the app is closed, via iOS Calendar
const next = computed(() => store.status.value.nextDate)
async function shareFile(name: string, type: string, content: string) {
  const file = new File([content], name, { type })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name })
      return
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
function addToCalendar() {
  if (!next.value) return
  shareFile(`feeding-${toDateInput(next.value)}.ics`, 'text/calendar', feedingIcs(store.pet.value.name, next.value, prefs.value.dayBefore, prefs.value.dayOf))
}

// ----- backup
async function exportJson() {
  try {
    await shareFile(`snake-tracker-${toDateInput(new Date())}.json`, 'application/json', store.exportData())
    localStorage.setItem('lastBackup', new Date().toISOString())
    lastBackup.value = localStorage.getItem('lastBackup')
  } catch (e) {
    toast.add({ title: 'Экспорт не удался', description: (e as Error).message, color: 'error' })
  }
}
const lastBackup = ref<string | null>(null)
onMounted(() => { try { lastBackup.value = localStorage.getItem('lastBackup') } catch {} })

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
    title: 'Заменить все данные?',
    description: `В копии: ${data.feedings.length} кормл., ${data.sheds.length} линек, ${data.measurements.length} измер. (питомец «${data.pet.name}»). Текущие данные будут полностью заменены. Сначала сделайте экспорт, если они нужны.`,
    confirmLabel: 'Заменить',
    danger: true
  })
  if (!ok) return
  await store.importData(data)
  interval.value = store.settings.value.feedingIntervalDays
  toast.add({ title: 'Данные восстановлены', color: 'success', icon: 'i-lucide-check' })
}

async function wipe() {
  const ok = await confirm.ask({ title: 'Удалить все данные?', description: 'Все кормления, линьки, измерения и журнал будут удалены с устройства. Это нельзя отменить.', confirmLabel: 'Удалить всё', danger: true })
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
  <div class="space-y-5">
    <PageHeader title="Настройки">
      <UButton to="/" icon="i-lucide-x" color="neutral" variant="ghost" size="xl" aria-label="Закрыть" />
    </PageHeader>

    <section class="space-y-2">
      <h2 class="text-sm font-semibold text-muted uppercase tracking-wider px-1">Кормление</h2>
      <div class="card p-4 space-y-3">
        <UFormField label="Интервал кормления, дней" description="Следующая дата = последнее фактическое кормление + интервал">
          <div class="flex gap-2 mt-1">
            <UInputNumber v-model="interval" :min="1" :max="90" size="xl" class="flex-1" />
            <UButton size="xl" label="Сохранить" :disabled="!intervalValid || interval === store.settings.value.feedingIntervalDays" @click="saveInterval" />
          </div>
        </UFormField>
      </div>
    </section>

    <section class="space-y-2">
      <h2 class="text-sm font-semibold text-muted uppercase tracking-wider px-1">Напоминания</h2>
      <div class="card divide-y divide-default">
        <div class="flex items-center justify-between gap-3 p-4">
          <span>За день до кормления</span>
          <USwitch :model-value="prefs.dayBefore" size="lg" @update:model-value="setPref('dayBefore', $event)" />
        </div>
        <div class="flex items-center justify-between gap-3 p-4">
          <span>В день кормления</span>
          <USwitch :model-value="prefs.dayOf" size="lg" @update:model-value="setPref('dayOf', $event)" />
        </div>
        <div class="flex items-center justify-between gap-3 p-4">
          <span>После окончания линьки</span>
          <USwitch :model-value="prefs.shedEnded" size="lg" @update:model-value="setPref('shedEnded', $event)" />
        </div>
        <div class="p-4 space-y-3">
          <p class="text-sm text-muted">
            Напоминания показываются внутри приложения, когда оно открыто. Во время линьки напоминания о кормлении не показываются.
          </p>
          <p class="text-sm text-muted">
            Push-уведомления при закрытом приложении на iOS требуют сервера, поэтому не используются.
            Вместо них можно добавить плановое кормление в Календарь iPhone — с напоминанием накануне и в день кормления.
          </p>
          <UButton
            block size="xl" color="neutral" variant="soft" icon="i-lucide-calendar-plus"
            :disabled="!next || store.status.value.state === 'shedding' || store.status.value.state === 'postponed'"
            :label="next ? `В Календарь: ${fmtDate(next)}` : 'В Календарь (нет даты)'"
            @click="addToCalendar"
          />
        </div>
      </div>
    </section>

    <section class="space-y-2">
      <h2 class="text-sm font-semibold text-muted uppercase tracking-wider px-1">Оформление</h2>
      <div class="card p-2 grid grid-cols-3 gap-1">
        <UButton
          v-for="t in themeItems" :key="t.value" :icon="t.icon" :label="t.label" size="lg" class="flex-col py-3 text-xs"
          :color="theme === t.value ? 'primary' : 'neutral'" :variant="theme === t.value ? 'soft' : 'ghost'"
          @click="theme = t.value as any"
        />
      </div>
    </section>

    <section class="space-y-2">
      <h2 class="text-sm font-semibold text-muted uppercase tracking-wider px-1">Резервная копия</h2>
      <div class="card p-4 space-y-3">
        <p class="text-sm text-muted">
          Данные хранятся только на этом iPhone. Удаление приложения с экрана «Домой» или очистка данных Safari сотрёт их.
          Регулярно сохраняйте копию в «Файлы» или iCloud Drive.
        </p>
        <p class="text-sm" :class="lastBackup ? 'text-muted' : 'text-warning'">
          {{ lastBackup ? `Последний экспорт: ${fmtDateTime(lastBackup)}` : 'Резервная копия ещё не создавалась' }}
        </p>
        <UButton block size="xl" icon="i-lucide-download" label="Экспорт в JSON" @click="exportJson" />
        <UButton block size="xl" color="neutral" variant="soft" icon="i-lucide-upload" label="Импорт из JSON" @click="fileInput?.click()" />
        <input ref="fileInput" type="file" accept="application/json,.json" class="hidden" @change="onFile">
      </div>
    </section>

    <section class="space-y-2">
      <h2 class="text-sm font-semibold text-muted uppercase tracking-wider px-1">Приложение</h2>
      <div class="card p-4 space-y-3 text-sm text-muted">
        <p class="flex items-center gap-2">
          <UIcon name="i-lucide-smartphone" class="size-4" />
          {{ standalone ? 'Установлено на экран «Домой»' : 'Открыто в браузере. Для установки: «Поделиться» → «На экран Домой».' }}
        </p>
        <p>Работает без интернета. Данные никуда не отправляются.</p>
      </div>
      <UButton block size="xl" color="error" variant="ghost" icon="i-lucide-trash-2" label="Удалить все данные" @click="wipe" />
    </section>
  </div>
</template>

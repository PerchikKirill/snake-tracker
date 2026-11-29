<script setup lang="ts">
const store = useSnakeStore()
const toast = useToast()
const confirm = useConfirm()

const feedOpen = ref(false)
const measureOpen = ref(false)
const shedEndOpen = ref(false)
const shedStartOpen = ref(false)
const nameOpen = ref(false)
const nameDraft = ref('')
const shedDate = ref('')

const st = computed(() => store.status.value)
const shedding = computed(() => !!store.activeShed.value)
const growth = computed(() => growthStats(store.measurements.value))
const prefs = computed(() => store.settings.value.reminderPreferences)

/** In-app reminders (shown while the app is open). */
const reminder = computed(() => {
  const s = st.value
  if (s.state === 'soon' && s.daysLeft === 1 && prefs.value.dayBefore) return { icon: 'i-lucide-bell', text: 'Завтра плановое кормление' }
  if (s.state === 'feed-now' && s.daysLeft === 0 && prefs.value.dayOf) return { icon: 'i-lucide-bell-ring', text: 'Сегодня день кормления' }
  if (s.state === 'shed-ended' && prefs.value.shedEnded) return { icon: 'i-lucide-calendar-check', text: 'Линька закончилась — проверьте график кормления' }
  return null
})

function openName() {
  nameDraft.value = store.pet.value.name
  nameOpen.value = true
}
async function saveName() {
  await store.renamePet(nameDraft.value)
  nameOpen.value = false
}

async function onFeed() {
  if (shedding.value) {
    const ok = await confirm.ask({ title: 'Змея в линьке', description: 'Обычно во время линьки не кормят. Всё равно записать кормление?', confirmLabel: 'Записать' })
    if (!ok) return
  }
  feedOpen.value = true
}

function openShedStart() {
  shedDate.value = toLocalInput(new Date())
  shedStartOpen.value = true
}
async function startShed() {
  try {
    await store.startShed(fromLocalInput(shedDate.value))
    shedStartOpen.value = false
    toast.add({ title: 'Линька началась', description: 'Напоминания о кормлении приостановлены.', icon: 'i-lucide-sparkles', color: 'info' })
  } catch (e) {
    toast.add({ title: (e as Error).message, color: 'error' })
  }
}

function openShedEnd() {
  shedDate.value = toLocalInput(new Date())
  shedEndOpen.value = true
}
async function endShed() {
  try {
    await store.endShed(fromLocalInput(shedDate.value))
    shedEndOpen.value = false
    const s = store.status.value
    if (s.state === 'shed-ended') {
      toast.add({ title: 'Линька завершилась', description: 'Плановое кормление отложено. Отметьте кормление, когда покормите змею.', icon: 'i-lucide-bell-ring', color: 'warning', duration: 8000 })
    } else {
      toast.add({ title: 'Линька завершилась', description: s.nextDate ? `График сохранён: кормление ${fmtDate(s.nextDate)}.` : undefined, icon: 'i-lucide-check', color: 'success' })
    }
  } catch (e) {
    toast.add({ title: (e as Error).message, color: 'error' })
  }
}

function onFed() {
  const next = store.status.value.nextDate
  toast.add({ title: 'Кормление записано', description: next ? `Следующее — ${fmtDate(next)}` : undefined, icon: 'i-lucide-check', color: 'success' })
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Snake Tracker">
      <UButton to="/settings" icon="i-lucide-settings" color="neutral" variant="ghost" size="xl" aria-label="Настройки" />
    </PageHeader>

    <!-- Pet -->
    <button class="card w-full flex items-center gap-3 p-4 text-left active:scale-[0.99] transition" @click="openName">
      <div class="size-12 rounded-2xl bg-primary/15 grid place-items-center shrink-0">
        <UIcon name="i-lucide-worm" class="size-7 text-primary" />
      </div>
      <div class="min-w-0 flex-1">
        <p class="text-lg font-semibold truncate">{{ store.pet.value.name }}</p>
        <p class="text-sm text-muted">{{ store.pet.value.species }}</p>
      </div>
      <UIcon name="i-lucide-pencil" class="size-4 text-muted" />
    </button>

    <UAlert v-if="reminder" :icon="reminder.icon" color="warning" variant="subtle" :title="reminder.text" />

    <StatusCard />

    <!-- Length -->
    <NuxtLink to="/growth" class="card flex items-center gap-3 p-4">
      <UIcon name="i-lucide-ruler" class="size-6 text-primary shrink-0" />
      <div class="flex-1 min-w-0">
        <p class="text-xs text-muted">Последняя измеренная длина</p>
        <p class="font-semibold">{{ growth.current ? fmtCm(growth.current.lengthCm) : 'Нет измерений' }}
          <span v-if="growth.current" class="text-xs text-muted font-normal">· {{ fmtDate(growth.current.date) }}</span>
        </p>
      </div>
      <UBadge v-if="growth.lastDelta !== null" :color="growth.lastDelta >= 0 ? 'success' : 'neutral'" variant="soft" size="lg">
        {{ fmtDelta(growth.lastDelta) }}
      </UBadge>
      <UIcon name="i-lucide-chevron-right" class="size-5 text-muted" />
    </NuxtLink>

    <!-- Actions -->
    <div class="grid grid-cols-2 gap-3 pt-1">
      <UButton
        size="xl" class="col-span-2 justify-center py-4 text-lg rounded-2xl" icon="i-lucide-utensils"
        :color="shedding ? 'neutral' : 'primary'" :variant="shedding ? 'soft' : 'solid'" label="Покормил" @click="onFeed"
      />
      <UButton
        v-if="!shedding" size="xl" class="col-span-2 justify-center py-3.5 rounded-2xl" icon="i-lucide-sparkles"
        color="info" variant="soft" label="Началась линька" @click="openShedStart"
      />
      <UButton
        v-else size="xl" class="col-span-2 justify-center py-3.5 rounded-2xl" icon="i-lucide-circle-check"
        color="info" label="Линька завершилась" @click="openShedEnd"
      />
      <UButton size="xl" class="col-span-2 justify-center py-3.5 rounded-2xl" icon="i-lucide-ruler" color="neutral" variant="soft" label="Записать длину" @click="measureOpen = true" />
    </div>

    <FeedingModal v-model:open="feedOpen" @saved="onFed" />
    <MeasurementModal v-model:open="measureOpen" />

    <UModal v-model:open="shedStartOpen" title="Началась линька" description="Напоминания о кормлении будут приостановлены.">
      <template #body>
        <UFormField label="Дата и время начала">
          <UInput v-model="shedDate" type="datetime-local" size="xl" class="w-full" />
        </UFormField>
      </template>
      <template #footer>
        <UButton size="xl" block color="info" icon="i-lucide-sparkles" label="Начать линьку" :disabled="!shedDate" @click="startShed" />
      </template>
    </UModal>

    <UModal v-model:open="shedEndOpen" title="Линька завершилась" description="Кормление не будет записано автоматически.">
      <template #body>
        <UFormField label="Дата и время окончания">
          <UInput v-model="shedDate" type="datetime-local" size="xl" class="w-full" />
        </UFormField>
      </template>
      <template #footer>
        <UButton size="xl" block color="info" icon="i-lucide-check" label="Завершить линьку" :disabled="!shedDate" @click="endShed" />
      </template>
    </UModal>

    <UModal v-model:open="nameOpen" title="Имя питомца">
      <template #body>
        <UInput v-model="nameDraft" size="xl" class="w-full" maxlength="40" @keydown.enter="saveName" />
      </template>
      <template #footer>
        <UButton size="xl" block label="Сохранить" :disabled="!nameDraft.trim()" @click="saveName" />
      </template>
    </UModal>
  </div>
</template>

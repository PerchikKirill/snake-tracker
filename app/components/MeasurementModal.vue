<script setup lang="ts">
import type { Measurement } from '~/utils/types'

const props = defineProps<{ measurement?: Measurement | null }>()
const open = defineModel<boolean>('open', { default: false })
const store = useSnakeStore()
const confirm = useConfirm()

const NONE = ''
const date = ref('')
const length = ref('')
const shedId = ref<string>(NONE)
const notes = ref('')
const saving = ref(false)
const others = ref<Measurement[]>([])

/** Suggest the most recent shed that ended up to 14 days before the measurement date. */
function suggestShed(dateStr: string): string {
  const s = store.shedsSorted.value.find(s => s.endDate && dayDiff(s.endDate, dateStr) >= 0 && dayDiff(s.endDate, dateStr) <= 14)
  return s?.id ?? NONE
}

watch(open, (v) => {
  if (!v) return
  const m = props.measurement
  others.value = store.measurements.value.filter(x => x.id !== m?.id)
  date.value = m?.date ?? toDateInput(new Date())
  length.value = m ? String(m.lengthCm).replace('.', ',') : ''
  shedId.value = m ? (m.sheddingId ?? NONE) : suggestShed(date.value)
  notes.value = m?.notes ?? ''
}, { immediate: true })

const parsed = computed(() => {
  const n = Number(length.value.replace(',', '.').trim())
  return length.value.trim() && Number.isFinite(n) && n > 0 && n < 1000 ? Math.round(n * 10) / 10 : null
})
const valid = computed(() => parsed.value !== null && /^\d{4}-\d{2}-\d{2}$/.test(date.value))
const prev = computed(() => sortMeasurements(others.value.filter(m => m.date <= date.value)).at(-1) ?? null)

async function save() {
  if (!valid.value) return
  saving.value = true
  try {
    await store.saveMeasurement({
      id: props.measurement?.id ?? uid(),
      date: date.value,
      lengthCm: parsed.value!,
      sheddingId: shedId.value || null,
      notes: notes.value.trim()
    })
    open.value = false
  } finally {
    saving.value = false
  }
}

async function remove() {
  if (!props.measurement) return
  if (await confirm.ask({ title: 'Удалить измерение?', description: `${fmtDate(props.measurement.date)}: ${fmtCm(props.measurement.lengthCm)}`, confirmLabel: 'Удалить измерение', danger: true })) {
    await store.removeMeasurement(props.measurement.id)
    open.value = false
  }
}
</script>

<template>
  <AppSheet v-model:open="open" :title="measurement ? 'Измерение' : 'Записать длину'" :done-disabled="!valid" :loading="saving" @done="save">
    <section>
      <div class="ios-list">
        <label class="ios-row">
          <span>Длина</span>
          <input
            v-model="length" inputmode="decimal" placeholder="0,0" autocomplete="off"
            class="ios-input ml-auto w-24 !text-[var(--ui-text)] tabular" aria-label="Длина в сантиметрах"
          >
          <span class="text-muted -ml-1.5">см</span>
        </label>
        <label class="ios-row">
          <span>Дата</span>
          <input v-model="date" type="date" class="ios-input ml-auto">
        </label>
      </div>
      <p class="ios-footer">
        <template v-if="parsed && prev">Предыдущее {{ fmtCm(prev.lengthCm) }} · изменение {{ fmtDelta(round1(parsed - prev.lengthCm)) }}</template>
        <template v-else>Точность до 0,1 см. Значения вводятся вручную.</template>
      </p>
    </section>

    <section>
      <div class="ios-list">
        <label class="ios-row">
          <span class="shrink-0">Линька</span>
          <select v-model="shedId" class="ios-input ml-auto appearance-none truncate">
            <option :value="NONE">Без привязки</option>
            <option v-for="s in store.shedsSorted.value" :key="s.id" :value="s.id">
              {{ fmtDate(s.startDate) }} – {{ s.endDate ? fmtDate(s.endDate) : 'идёт' }}
            </option>
          </select>
          <UIcon name="i-lucide-chevrons-up-down" class="size-4 text-muted -ml-1.5 shrink-0" />
        </label>
      </div>
      <p class="ios-footer">Необязательно. Подставляется линька, закончившаяся за последние 14 дней.</p>
    </section>

    <section>
      <p class="ios-header">Примечание</p>
      <div class="ios-list px-4 py-3">
        <textarea v-model="notes" rows="2" class="ios-textarea" placeholder="Например: мерил по нитке" />
      </div>
    </section>

    <div v-if="measurement" class="ios-list">
      <button class="ios-row justify-center text-[var(--destructive)]" @click="remove">Удалить измерение</button>
    </div>
  </AppSheet>
</template>

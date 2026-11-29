<script setup lang="ts">
import type { Measurement } from '~/utils/types'

const props = defineProps<{ measurement?: Measurement | null }>()
const open = defineModel<boolean>('open', { default: false })
const store = useSnakeStore()

const NONE = 'none'
const date = ref('')
const length = ref('')
const shedId = ref<string>(NONE)
const notes = ref('')
const saving = ref(false)

/** Suggest the most recent shed that ended up to 14 days before the measurement date. */
function suggestShed(dateStr: string): string {
  const s = store.shedsSorted.value.find(s => s.endDate && dayDiff(s.endDate, dateStr) >= 0 && dayDiff(s.endDate, dateStr) <= 14)
  return s?.id ?? NONE
}

watch(open, (v) => {
  if (!v) return
  const m = props.measurement
  date.value = m?.date ?? toDateInput(new Date())
  length.value = m ? String(m.lengthCm).replace('.', ',') : ''
  shedId.value = m ? (m.sheddingId ?? NONE) : suggestShed(date.value)
  notes.value = m?.notes ?? ''
}, { immediate: true })

const shedItems = computed(() => [
  { label: 'Без привязки', value: NONE },
  ...store.shedsSorted.value.map(s => ({
    label: `${fmtDate(s.startDate)} – ${s.endDate ? fmtDate(s.endDate) : 'идёт'}`,
    value: s.id
  }))
])

const parsed = computed(() => {
  const n = Number(length.value.replace(',', '.').trim())
  return Number.isFinite(n) && n > 0 && n < 1000 ? Math.round(n * 10) / 10 : null
})
const valid = computed(() => parsed.value !== null && /^\d{4}-\d{2}-\d{2}$/.test(date.value))

/** Snapshot of other measurements taken when the form opens (so the hint stays stable while closing). */
const others = ref<Measurement[]>([])
watch(open, (v) => { if (v) others.value = store.measurements.value.filter(m => m.id !== props.measurement?.id) }, { immediate: true })
const prev = computed(() => {
  const list = others.value.filter(m => m.date <= date.value)
  return sortMeasurements(list).at(-1) ?? null
})

async function save() {
  if (!valid.value) return
  saving.value = true
  try {
    await store.saveMeasurement({
      id: props.measurement?.id ?? uid(),
      date: date.value,
      lengthCm: parsed.value!,
      sheddingId: shedId.value === NONE ? null : shedId.value,
      notes: notes.value.trim()
    })
    open.value = false
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UModal v-model:open="open" :title="measurement ? 'Изменить измерение' : 'Записать длину'">
    <template #body>
      <div class="space-y-4">
        <UFormField label="Дата измерения">
          <UInput v-model="date" type="date" size="xl" class="w-full" />
        </UFormField>
        <UFormField label="Длина, см" hint="точность 0,1">
          <UInput v-model="length" inputmode="decimal" size="xl" class="w-full" placeholder="68,0" autofocus>
            <template #trailing><span class="text-muted">см</span></template>
          </UInput>
          <p v-if="parsed && prev" class="text-sm text-muted mt-1.5">
            Предыдущее: {{ fmtCm(prev.lengthCm) }} · изменение {{ fmtDelta(round1(parsed - prev.lengthCm)) }}
          </p>
        </UFormField>
        <UFormField label="Связь с линькой" hint="необязательно">
          <USelect v-model="shedId" :items="shedItems" size="xl" class="w-full" />
        </UFormField>
        <UFormField label="Примечание" hint="необязательно">
          <UTextarea v-model="notes" :rows="2" autoresize size="xl" class="w-full" placeholder="Например: мерил по нитке" />
        </UFormField>
      </div>
    </template>
    <template #footer>
      <UButton size="xl" block :loading="saving" :disabled="!valid" icon="i-lucide-check" label="Сохранить" @click="save" />
    </template>
  </UModal>
</template>

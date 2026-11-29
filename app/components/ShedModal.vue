<script setup lang="ts">
import type { Shedding } from '~/utils/types'

const props = defineProps<{ shed: Shedding | null }>()
const open = defineModel<boolean>('open', { default: false })
const store = useSnakeStore()
const toast = useToast()
const confirm = useConfirm()

const start = ref('')
const end = ref('')
const notes = ref('')
const saving = ref(false)

watch(open, (v) => {
  if (!v || !props.shed) return
  start.value = toLocalInput(props.shed.startDate)
  end.value = props.shed.endDate ? toLocalInput(props.shed.endDate) : ''
  notes.value = props.shed.notes
}, { immediate: true })

const err = computed(() => {
  if (!start.value) return 'Укажите дату начала.'
  if (end.value && new Date(end.value) < new Date(start.value)) return 'Окончание раньше начала.'
  if (!end.value && store.sheds.value.some(s => s.id !== props.shed?.id && !s.endDate)) return 'Уже идёт другая линька — укажите дату окончания.'
  return null
})

async function save() {
  if (!props.shed || err.value) return
  saving.value = true
  try {
    await store.saveShed({ ...props.shed, startDate: fromLocalInput(start.value), endDate: end.value ? fromLocalInput(end.value) : null, notes: notes.value.trim() })
    open.value = false
  } catch (e) {
    toast.add({ title: (e as Error).message, color: 'error' })
  } finally {
    saving.value = false
  }
}

async function remove() {
  if (!props.shed) return
  const active = !props.shed.endDate
  if (await confirm.ask({
    title: active ? 'Отменить начатую линьку?' : 'Удалить запись о линьке?',
    description: 'Привязка измерений к этой линьке будет снята.',
    confirmLabel: active ? 'Отменить линьку' : 'Удалить линьку',
    danger: true
  })) {
    await store.removeShed(props.shed.id)
    open.value = false
  }
}
</script>

<template>
  <AppSheet v-model:open="open" title="Линька" :done-disabled="!!err" :loading="saving" @done="save">
    <section>
      <div class="ios-list">
        <label class="ios-row">
          <span>Начало</span>
          <input v-model="start" type="datetime-local" class="ios-input ml-auto">
        </label>
        <label class="ios-row">
          <span>Окончание</span>
          <input v-model="end" type="datetime-local" class="ios-input ml-auto" :class="{ 'opacity-60': !end }">
        </label>
        <button v-if="end" class="ios-row text-primary" @click="end = ''">Линька ещё идёт</button>
      </div>
      <p class="ios-footer" :class="{ 'text-[var(--destructive)]': err }">{{ err ?? 'Пустое окончание — линька продолжается.' }}</p>
    </section>
    <section>
      <p class="ios-header">Примечание</p>
      <div class="ios-list px-4 py-3">
        <textarea v-model="notes" rows="3" class="ios-textarea" placeholder="Например: глаза помутнели, кожа сошла целиком" />
      </div>
    </section>
    <div class="ios-list">
      <button class="ios-row justify-center text-[var(--destructive)]" @click="remove">
        {{ shed && !shed.endDate ? 'Отменить линьку' : 'Удалить линьку' }}
      </button>
    </div>
  </AppSheet>
</template>

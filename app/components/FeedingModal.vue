<script setup lang="ts">
import type { Feeding } from '~/utils/types'

const props = defineProps<{ feeding?: Feeding | null }>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ saved: [Feeding] }>()
const store = useSnakeStore()
const confirm = useConfirm()

const date = ref('')
const notes = ref('')
const saving = ref(false)

watch(open, (v) => {
  if (!v) return
  date.value = toLocalInput(props.feeding?.date ?? new Date())
  notes.value = props.feeding?.notes ?? ''
}, { immediate: true })

const invalid = computed(() => !date.value || Number.isNaN(new Date(date.value).getTime()))
const future = computed(() => !invalid.value && new Date(date.value).getTime() > Date.now() + 60_000)

async function save() {
  if (invalid.value) return
  saving.value = true
  try {
    const f: Feeding = { id: props.feeding?.id ?? uid(), date: fromLocalInput(date.value), notes: notes.value.trim() }
    await store.saveFeeding(f)
    emit('saved', f)
    open.value = false
  } finally {
    saving.value = false
  }
}

async function remove() {
  if (!props.feeding) return
  if (await confirm.ask({ title: 'Удалить кормление?', description: 'Следующая дата будет пересчитана.', confirmLabel: 'Удалить кормление', danger: true })) {
    await store.removeFeeding(props.feeding.id)
    open.value = false
  }
}
</script>

<template>
  <AppSheet v-model:open="open" :title="feeding ? 'Кормление' : 'Новое кормление'" :done-disabled="invalid" :loading="saving" @done="save">
    <section>
      <div class="ios-list">
        <label class="ios-row">
          <span>Дата</span>
          <input v-model="date" type="datetime-local" class="ios-input ml-auto">
        </label>
      </div>
      <p class="ios-footer" :class="{ 'text-warning': future }">
        {{ future ? 'Дата в будущем — проверьте.' : 'Если забыли отметить вовремя, укажите фактическую дату.' }}
      </p>
    </section>
    <section>
      <p class="ios-header">Примечание</p>
      <div class="ios-list px-4 py-3">
        <textarea v-model="notes" rows="3" class="ios-textarea" placeholder="Например: мышь-подросток, съел сразу" />
      </div>
    </section>
    <div v-if="feeding" class="ios-list">
      <button class="ios-row justify-center text-[var(--destructive)]" @click="remove">Удалить кормление</button>
    </div>
  </AppSheet>
</template>

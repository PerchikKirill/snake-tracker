<script setup lang="ts">
import type { Feeding } from '~/utils/types'

const props = defineProps<{ feeding?: Feeding | null }>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ saved: [Feeding] }>()
const store = useSnakeStore()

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
</script>

<template>
  <UModal v-model:open="open" :title="feeding ? 'Изменить кормление' : 'Кормление'">
    <template #body>
      <div class="space-y-4">
        <UFormField label="Дата и время" :hint="future ? 'в будущем' : undefined">
          <UInput v-model="date" type="datetime-local" size="xl" class="w-full" />
        </UFormField>
        <UFormField label="Примечание" hint="необязательно">
          <UTextarea v-model="notes" :rows="2" autoresize size="xl" class="w-full" placeholder="Например: мышь-подросток, съел сразу" />
        </UFormField>
      </div>
    </template>
    <template #footer>
      <UButton size="xl" block :loading="saving" :disabled="invalid" icon="i-lucide-check" label="Сохранить" @click="save" />
    </template>
  </UModal>
</template>

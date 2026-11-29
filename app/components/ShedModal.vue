<script setup lang="ts">
import type { Shedding } from '~/utils/types'

const props = defineProps<{ shed: Shedding | null }>()
const open = defineModel<boolean>('open', { default: false })
const store = useSnakeStore()
const toast = useToast()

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
  if (!start.value) return 'Укажите дату начала'
  if (end.value && new Date(end.value) < new Date(start.value)) return 'Окончание раньше начала'
  if (!end.value && store.sheds.value.some(s => s.id !== props.shed?.id && !s.endDate)) return 'Уже есть активная линька — укажите дату окончания'
  return null
})

async function save() {
  if (!props.shed || err.value) return
  saving.value = true
  try {
    await store.saveShed({
      ...props.shed,
      startDate: fromLocalInput(start.value),
      endDate: end.value ? fromLocalInput(end.value) : null,
      notes: notes.value.trim()
    })
    open.value = false
  } catch (e) {
    toast.add({ title: (e as Error).message, color: 'error' })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UModal v-model:open="open" title="Линька">
    <template #body>
      <div class="space-y-4">
        <UFormField label="Начало">
          <UInput v-model="start" type="datetime-local" size="xl" class="w-full" />
        </UFormField>
        <UFormField label="Окончание" hint="пусто — линька идёт">
          <div class="flex gap-2">
            <UInput v-model="end" type="datetime-local" size="xl" class="flex-1" />
            <UButton v-if="end" icon="i-lucide-x" color="neutral" variant="soft" size="xl" aria-label="Очистить" @click="end = ''" />
          </div>
        </UFormField>
        <UFormField label="Примечание" hint="необязательно">
          <UTextarea v-model="notes" :rows="2" autoresize size="xl" class="w-full" placeholder="Например: глаза помутнели, сбросил целиком" />
        </UFormField>
        <p v-if="err" class="text-sm text-error">{{ err }}</p>
      </div>
    </template>
    <template #footer>
      <UButton size="xl" block :loading="saving" :disabled="!!err" icon="i-lucide-check" label="Сохранить" @click="save" />
    </template>
  </UModal>
</template>

<script setup lang="ts">
/**
 * Mandatory monthly backup (product requirement). Shown as a sheet that can't be swiped away;
 * the only alternative to exporting is "Remind me tomorrow".
 */
const store = useSnakeStore()
const toast = useToast()
const busy = ref(false)
const dismissed = ref(false)
const open = computed({
  get: () => store.ready.value && store.backupDue.value && !dismissed.value,
  set: (v) => { if (!v) dismissed.value = true }
})
const days = computed(() => daysSinceExport(store.backupState.value, store.now.value))

async function exportNow() {
  busy.value = true
  try {
    const r = await store.exportBackup()
    if (r !== 'cancelled') toast.add({ title: 'Копия сохранена', description: 'Следующее напоминание — через месяц.', color: 'success' })
  } catch (e) {
    toast.add({ title: 'Экспорт не удался', description: (e as Error).message, color: 'error' })
  } finally {
    busy.value = false
  }
}
async function later() {
  await store.snoozeBackup()
  dismissed.value = true
}
</script>

<template>
  <AppSheet v-model:open="open" title="Резервная копия" :dismissible="false" hide-done>
    <div class="text-center px-2">
      <div class="size-16 rounded-[1.125rem] bg-[#ff9f0a] grid place-items-center mx-auto">
        <UIcon name="i-ph-shield-warning-fill" class="size-9 text-white" />
      </div>
      <h3 class="text-[1.375rem] font-bold mt-4">Пора сохранить копию</h3>
      <p class="text-[0.9375rem] text-muted mt-2">
        {{ days === null ? 'Копия ещё ни разу не сохранялась.' : `Последняя копия — ${daysWord(days)} назад.` }}
        Данные есть только на этом iPhone и пропадут, если удалить приложение или очистить Safari.
      </p>
    </div>
    <section>
      <div class="ios-list">
        <div class="ios-row"><span class="text-muted w-5 text-center">1</span><span>Нажмите «Отправить копию»</span></div>
        <div class="ios-row"><span class="text-muted w-5 text-center">2</span><span>Выберите Telegram</span></div>
        <div class="ios-row"><span class="text-muted w-5 text-center">3</span><span>Отправьте в «Избранное»</span></div>
      </div>
      <p class="ios-footer">Восстановить: сохраните файл из Telegram в «Файлы» → Настройки → Импорт.</p>
    </section>
    <div class="space-y-2">
      <button
        class="w-full min-h-[3.125rem] rounded-[0.875rem] bg-primary text-inverted text-[1.0625rem] font-semibold flex items-center justify-center gap-2 active:opacity-70 disabled:opacity-50"
        :disabled="busy" @click="exportNow"
      >
        <UIcon :name="busy ? 'i-lucide-loader-circle' : 'i-lucide-send'" class="size-5" :class="{ 'animate-spin': busy }" /> Отправить копию
      </button>
      <button class="w-full min-h-11 text-primary text-[1.0625rem] active:opacity-50" :disabled="busy" @click="later">Напомнить завтра</button>
    </div>
  </AppSheet>
</template>

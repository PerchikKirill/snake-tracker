<script setup lang="ts">
const { state, answer } = useConfirm()
const open = computed({
  get: () => state.value.open,
  set: (v) => { if (!v) answer(false) }
})
</script>

<template>
  <UModal v-model:open="open" :title="state.title" :description="state.description || undefined">
    <template #footer>
      <div class="grid grid-cols-2 gap-2 w-full">
        <UButton size="xl" color="neutral" variant="soft" block label="Отмена" @click="answer(false)" />
        <UButton size="xl" :color="state.danger ? 'error' : 'primary'" block :label="state.confirmLabel || 'Да'" @click="answer(true)" />
      </div>
    </template>
  </UModal>
</template>

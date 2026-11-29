<script setup lang="ts">
/** iOS action sheet for confirmations: grouped actions + separate Cancel. */
const { state, answer } = useConfirm()
const open = computed({
  get: () => state.value.open,
  set: (v) => { if (!v) answer(false) }
})
</script>

<template>
  <UDrawer
    v-model:open="open"
    :handle="false"
    :title="state.title"
    :ui="{ content: 'bg-transparent ring-0 border-0 shadow-none z-[70]', overlay: 'bg-black/40 z-[70]' }"
  >
    <template #content>
      <div class="px-2 pb-2 space-y-2 safe-bottom max-w-xl w-full mx-auto">
        <div class="rounded-[0.875rem] overflow-hidden bg-[var(--bar-bg)] backdrop-blur-2xl">
          <div class="px-4 py-3.5 text-center">
            <p class="text-[0.8125rem] font-semibold text-muted">{{ state.title }}</p>
            <p v-if="state.description" class="text-[0.8125rem] text-muted mt-1">{{ state.description }}</p>
          </div>
          <button
            class="w-full min-h-14 text-[1.25rem] border-t-[0.5px] border-[var(--ui-border)] active:bg-[var(--ui-bg-elevated)]"
            :class="state.danger ? 'text-[var(--destructive)]' : 'text-primary'"
            @click="answer(true)"
          >
            {{ state.confirmLabel || 'Да' }}
          </button>
        </div>
        <button
          class="w-full min-h-14 rounded-[0.875rem] bg-[var(--ui-bg-muted)] text-primary text-[1.25rem] font-semibold active:bg-[var(--ui-bg-elevated)]"
          @click="answer(false)"
        >
          Отмена
        </button>
      </div>
    </template>
  </UDrawer>
</template>

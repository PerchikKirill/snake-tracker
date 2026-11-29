<script setup lang="ts">
/**
 * iOS-style sheet: grabber, swipe down to dismiss, nav bar with Cancel / Title / Done.
 */
const props = withDefaults(defineProps<{
  title: string
  doneLabel?: string
  doneDisabled?: boolean
  loading?: boolean
  /** false: no swipe/tap-outside dismissal and no Cancel (mandatory sheets) */
  dismissible?: boolean
  hideDone?: boolean
}>(), { doneLabel: 'Готово', dismissible: true })

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ done: [] }>()
</script>

<template>
  <UDrawer
    v-model:open="open"
    :dismissible="props.dismissible"
    :handle="props.dismissible"
    :title="title"
    :ui="{
      content: 'bg-[var(--sheet-bg)] rounded-t-[1.25rem] max-h-[94dvh] ring-0 border-0',
      handle: '!w-9 !h-[5px] !mt-1.5 bg-[var(--ui-bg-accented)]'
    }"
  >
    <template #content>
      <div class="sheet flex flex-col min-h-0 safe-bottom">
        <header class="grid grid-cols-[1fr_auto_1fr] items-center px-2 pt-2 pb-1 min-h-11">
          <div>
            <button
              v-if="props.dismissible"
              class="text-primary text-[1.0625rem] px-2 min-h-11 active:opacity-50"
              @click="open = false"
            >
              Отмена
            </button>
          </div>
          <h2 class="font-semibold text-[1.0625rem] text-center truncate">{{ title }}</h2>
          <div class="flex justify-end">
            <button
              v-if="!hideDone"
              class="text-primary font-semibold text-[1.0625rem] px-2 min-h-11 active:opacity-50 disabled:opacity-35"
              :disabled="doneDisabled || loading"
              @click="emit('done')"
            >
              <UIcon v-if="loading" name="i-lucide-loader-circle" class="size-5 animate-spin" />
              <template v-else>{{ doneLabel }}</template>
            </button>
          </div>
        </header>
        <div class="overflow-y-auto px-4 pt-3 pb-6 space-y-6">
          <slot />
        </div>
      </div>
    </template>
  </UDrawer>
</template>

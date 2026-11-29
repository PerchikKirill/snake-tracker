<script setup lang="ts">
/** Large title header. Scrolls with the page: no sticky back button, no compact bar. */
const props = defineProps<{ title: string, subtitle?: string, back?: { to: string, label: string } }>()
const router = useRouter()

function goBack() {
  if (window.history.state?.back) router.back()
  else router.push(props.back!.to)
}
</script>

<template>
  <header class="pt-2 pb-2">
    <div class="flex items-center justify-between min-h-11 -mx-2">
      <button v-if="back" class="flex items-center text-primary text-[1.0625rem] min-h-11 pr-2 active:opacity-50" @click="goBack">
        <UIcon name="i-ph-caret-left-bold" class="size-5 mr-0.5" />{{ back.label }}
      </button>
      <span v-else />
      <div class="flex items-center gap-1"><slot /></div>
    </div>
    <h1 class="text-[2.125rem] leading-[1.15] font-bold tracking-[0.01em]">{{ title }}</h1>
    <p v-if="subtitle" class="text-[0.9375rem] text-muted mt-0.5">{{ subtitle }}</p>
  </header>
</template>

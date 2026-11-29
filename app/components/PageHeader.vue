<script setup lang="ts">
/**
 * iOS large title that collapses into a blurred inline nav bar on scroll (like Health).
 */
const props = withDefaults(defineProps<{
  title: string
  subtitle?: string
  back?: { to: string, label: string }
  /** false: no compact title bar on scroll */
  collapse?: boolean
}>(), { collapse: true })
const router = useRouter()

const scrolled = ref(false)
function onScroll() { scrolled.value = window.scrollY > 52 }
onMounted(() => { onScroll(); window.addEventListener('scroll', onScroll, { passive: true }) })
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))

function goBack() {
  if (window.history.state?.back) router.back()
  else router.push(props.back!.to)
}
</script>

<template>
  <!-- compact bar -->
  <div
    v-if="collapse"
    class="fixed top-0 inset-x-0 z-30 safe-top transition-opacity duration-200"
    :class="scrolled ? 'opacity-100' : 'opacity-0 pointer-events-none'"
    aria-hidden="true"
  >
    <div class="absolute inset-0 bg-[var(--bar-bg)] backdrop-blur-xl border-b-[0.5px] border-[var(--ui-border)]" />
    <div class="relative max-w-xl mx-auto h-11 px-2 grid grid-cols-[1fr_auto_1fr] items-center">
      <span />
      <span class="font-semibold text-[1.0625rem] truncate">{{ title }}</span>
      <span />
    </div>
  </div>

  <!-- buttons stay on top of both states -->
  <div class="fixed top-0 inset-x-0 z-30 safe-top pointer-events-none">
    <div class="max-w-xl mx-auto h-11 px-2 mt-0.5 flex items-center justify-between">
      <button v-if="back" class="pointer-events-auto flex items-center text-primary text-[1.0625rem] min-h-11 pr-2 active:opacity-50" @click="goBack">
        <UIcon name="i-ph-caret-left-bold" class="size-5 mr-0.5" />{{ back.label }}
      </button>
      <span v-else />
      <div class="pointer-events-auto flex items-center gap-1"><slot /></div>
    </div>
  </div>

  <header class="relative pt-12 pb-2">
    <h1 class="text-[2.125rem] leading-[1.15] font-bold tracking-[0.01em]">{{ title }}</h1>
    <p v-if="subtitle" class="text-[0.9375rem] text-muted mt-0.5">{{ subtitle }}</p>
  </header>
</template>

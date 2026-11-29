<script setup lang="ts">
/**
 * List row with iOS swipe-to-delete. Swipe left reveals the destructive action.
 * Deleting is also available inside the edit sheet (accessible alternative to the gesture).
 */
const props = withDefaults(defineProps<{ actionLabel?: string }>(), { actionLabel: 'Удалить' })
const emit = defineEmits<{ open: [], action: [] }>()

const ACTION_W = 88
const x = ref(0)
const dragging = ref(false)
let startX = 0
let startY = 0
let base = 0
let axis: 'x' | 'y' | null = null

// Only one row open at a time
const openRow = useState<symbol | null>('swipe-open-row', () => null)
const id = Symbol('row')
watch(openRow, (v) => { if (v !== id) x.value = 0 })

function onStart(e: TouchEvent) {
  const t = e.touches[0]!
  startX = t.clientX
  startY = t.clientY
  base = x.value
  axis = null
  dragging.value = true
}
function onMove(e: TouchEvent) {
  const t = e.touches[0]!
  const dx = t.clientX - startX
  const dy = t.clientY - startY
  if (!axis) {
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
    axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
  }
  if (axis !== 'x') return
  e.preventDefault()
  x.value = Math.min(0, Math.max(-ACTION_W * 1.4, base + dx))
}
function onEnd() {
  dragging.value = false
  if (axis !== 'x') return
  if (x.value < -ACTION_W / 2) {
    x.value = -ACTION_W
    openRow.value = id
  } else {
    x.value = 0
  }
}
function onTap() {
  if (x.value !== 0) {
    x.value = 0
    return
  }
  emit('open')
}
function onAction() {
  x.value = 0
  emit('action')
}
</script>

<template>
  <div class="relative overflow-hidden">
    <button
      v-show="x < 0"
      class="absolute inset-y-0 right-0 bg-[var(--destructive)] text-white text-[0.9375rem] font-medium"
      :style="{ width: `${Math.max(ACTION_W, -x)}px` }"
      :aria-label="props.actionLabel"
      tabindex="-1"
      @click="onAction"
    >
      {{ props.actionLabel }}
    </button>
    <div
      class="relative"
      :style="{ transform: `translateX(${x}px)`, transition: dragging ? 'none' : 'transform 0.25s cubic-bezier(.2,.8,.2,1)' }"
      @touchstart.passive="onStart"
      @touchmove="onMove"
      @touchend="onEnd"
      @touchcancel="onEnd"
    >
      <button class="ios-row" @click="onTap">
        <slot />
        <UIcon name="i-lucide-chevron-right" class="size-4 text-[var(--ui-bg-accented)] shrink-0 ml-auto" />
      </button>
    </div>
  </div>
</template>

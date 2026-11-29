<script setup lang="ts">
/** Small bar chart; last bar in color, others muted. Optional reference line and labels. */
const props = withDefaults(defineProps<{
  values: number[]
  color: string
  width?: number
  height?: number
  refValue?: number | null
  labels?: string[]
  highlight?: 'last' | 'all'
}>(), { width: 92, height: 56, refValue: null, highlight: 'last' })

const max = computed(() => Math.max(...props.values, props.refValue ?? 0, 1))
const gap = computed(() => props.values.length > 10 ? 3 : 5)
const bw = computed(() => Math.min(props.labels ? 28 : 12, Math.max(3, (props.width - gap.value * (props.values.length - 1)) / props.values.length)))
/** Bars are right-aligned like Health when they don't fill the width */
const x0 = computed(() => props.width - (bw.value * props.values.length + gap.value * (props.values.length - 1)))
const lh = computed(() => props.labels ? 18 : 0)
const ch = computed(() => props.height - lh.value)
const y = (v: number) => ch.value - Math.max(3, (v / max.value) * ch.value)
</script>

<template>
  <svg :width="width" :height="height" :viewBox="`0 0 ${width} ${height}`" class="block overflow-visible" aria-hidden="true">
    <rect
      v-for="(v, i) in values" :key="i"
      :x="x0 + i * (bw + gap)" :y="y(v)" :width="bw" :height="ch - y(v)" :rx="Math.min(bw / 2, 4)"
      :fill="highlight === 'all' || i === values.length - 1 ? color : 'var(--chart-muted)'"
    />
    <line
      v-if="refValue !== null" x1="0" :x2="width" :y1="y(refValue)" :y2="y(refValue)"
      :stroke="color" stroke-width="3" stroke-linecap="round"
    />
    <template v-if="labels">
      <text
        v-for="(l, i) in labels" :key="`l${i}`" :x="x0 + i * (bw + gap) + bw / 2" :y="height - 2"
        text-anchor="middle" font-size="12" fill="var(--ui-text-muted)"
      >{{ l }}</text>
    </template>
  </svg>
</template>

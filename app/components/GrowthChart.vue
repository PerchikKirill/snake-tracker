<script setup lang="ts">
import { Chart as ChartJS, LineElement, PointElement, LinearScale, Tooltip, Filler, type ChartOptions } from 'chart.js'
import { Line } from 'vue-chartjs'
import type { Measurement } from '~/utils/types'

ChartJS.register(LineElement, PointElement, LinearScale, Tooltip, Filler)

const props = defineProps<{ measurements: Measurement[] }>()
const colorMode = useColorMode()

const sorted = computed(() => sortMeasurements(props.measurements))

const data = computed(() => ({
  datasets: [{
    data: sorted.value.map(m => ({ x: parseDate(m.date).getTime(), y: m.lengthCm })),
    borderColor: '#568448',
    backgroundColor: 'rgba(86,132,72,0.15)',
    pointBackgroundColor: '#568448',
    pointRadius: 5,
    pointHoverRadius: 8,
    pointHitRadius: 18,
    borderWidth: 2.5,
    tension: 0.25,
    fill: true
  }]
}))

const options = computed<ChartOptions<'line'>>(() => {
  const dark = colorMode.value === 'dark'
  const grid = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'
  const tick = dark ? '#a8a29e' : '#78716c'
  const ys = sorted.value.map(m => m.lengthCm)
  const pad = Math.max(1, (Math.max(...ys) - Math.min(...ys)) * 0.15)
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 300 },
    interaction: { mode: 'nearest', intersect: false },
    scales: {
      x: {
        type: 'linear',
        grid: { color: grid },
        ticks: {
          color: tick, maxRotation: 0, autoSkip: true, maxTicksLimit: 5,
          callback: v => new Date(Number(v)).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
        }
      },
      y: {
        suggestedMin: Math.floor(Math.min(...ys) - pad),
        suggestedMax: Math.ceil(Math.max(...ys) + pad),
        grid: { color: grid },
        ticks: { color: tick, callback: v => `${v} см` }
      }
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        displayColors: false,
        padding: 10,
        callbacks: {
          title: items => fmtDate(new Date(items[0]!.parsed.x as number), true),
          label: item => fmtCm(item.parsed.y as number)
        }
      }
    }
  }
})
</script>

<template>
  <div class="h-64">
    <Line :data="data" :options="options" />
  </div>
</template>

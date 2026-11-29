<script setup lang="ts">
defineProps<{ icon: string, label: string, to?: string }>()
defineEmits<{ click: [] }>()
const NuxtLink = resolveComponent('NuxtLink')
</script>

<template>
  <component
    :is="to ? NuxtLink : 'button'"
    :to="to"
    :aria-label="label"
    class="size-11 grid place-items-center text-primary active:opacity-50"
    @click="$emit('click')"
  >
    <UIcon :name="icon" class="size-6" />
  </component>
</template>

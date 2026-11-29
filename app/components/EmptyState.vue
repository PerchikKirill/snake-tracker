<script setup lang="ts">
defineProps<{ icon: string, text: string }>()
</script>

<template>
  <div class="card flex flex-col items-center text-center gap-2 py-10 px-6 text-muted">
    <UIcon :name="icon" class="size-10 opacity-60" />
    <p>{{ text }}</p>
    <slot />
  </div>
</template>

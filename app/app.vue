<script setup lang="ts">
const store = useSnakeStore()
const colorMode = useColorMode()
onMounted(() => store.init())
watch(() => store.settings.value.theme, (t) => { colorMode.preference = t }, { immediate: true })
</script>

<template>
  <UApp :toaster="{ position: 'top-center' }">
    <div class="min-h-dvh flex flex-col max-w-xl mx-auto">
      <main class="flex-1 px-4 safe-top pb-28">
        <div v-if="store.error.value" class="mt-6">
          <UAlert color="error" icon="i-lucide-triangle-alert" title="Ошибка хранилища" :description="store.error.value" />
        </div>
        <div v-else-if="!store.ready.value" class="mt-24 flex justify-center text-muted">
          <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin" />
        </div>
        <NuxtPage v-else />
      </main>
      <AppTabBar />
      <ConfirmHost />
    </div>
  </UApp>
</template>

<script setup lang="ts">
const store = useSnakeStore()
const route = useRoute()
const colorMode = useColorMode()
// Apple HIG: follow the system appearance, no in-app switch
colorMode.preference = 'system'
onMounted(() => store.init())
</script>

<template>
  <UApp :toaster="{ position: 'top-center' }">
    <div class="relative min-h-dvh">
      <div v-if="route.path === '/'" class="hero-wash" />
      <div class="relative max-w-xl mx-auto">
        <main class="px-4 safe-top pb-[calc(max(env(safe-area-inset-bottom),0.75rem)+6rem)]">
          <div v-if="store.error.value" class="pt-16">
            <div class="ios-list p-4">
              <p class="font-semibold">Не удалось открыть данные</p>
              <p class="text-[0.9375rem] text-muted mt-1">{{ store.error.value }}</p>
            </div>
          </div>
          <div v-else-if="!store.ready.value" class="pt-32 flex justify-center text-muted">
            <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin" />
          </div>
          <NuxtPage v-else />
        </main>
      </div>
      <AppTabBar />
      <ConfirmHost />
      <BackupReminder />
    </div>
  </UApp>
</template>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-900">
    <main class="flex min-h-screen flex-col items-center justify-center gap-8 px-4 py-8">
      <a href="/" class="text-center">
        <span class="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-600 text-white">
          <IconHeartHandshake :size="32" />
        </span>
        <p class="text-xl font-bold text-gray-900 dark:text-white">MediConnector</p>
      </a>
      <div class="flex w-full justify-center text-base text-gray-900 dark:text-gray-100">
        <RouterView />
      </div>
    </main>
    <SnackBar />
  </div>
</template>

<script setup lang="ts">
import { IconHeartHandshake } from '@tabler/icons-vue'
import { SnackBar } from 'ornito'
</script>

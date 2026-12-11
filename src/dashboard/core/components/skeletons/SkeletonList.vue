<script setup lang="ts">
import SkeletonLine from './SkeletonLine.vue'

withDefaults(defineProps<{ rows?: number }>(), { rows: 4 })
</script>

<template>
  <ul class="divide-y divide-gray-200 dark:divide-gray-700" role="status" aria-label="Cargando">
    <li v-for="i in rows" :key="i" class="flex items-center justify-between gap-3 py-3">
      <div class="flex-1 space-y-2">
        <SkeletonLine class="h-4" :class="i % 2 ? 'w-1/2' : 'w-2/5'" />
        <SkeletonLine class="h-3 w-3/4" />
        <SkeletonLine class="h-3 w-1/3" />
      </div>
      <SkeletonLine class="h-6 w-20 rounded-full" />
    </li>
  </ul>
</template>

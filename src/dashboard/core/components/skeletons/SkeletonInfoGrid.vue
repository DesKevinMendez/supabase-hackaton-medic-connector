<script setup lang="ts">
import SkeletonLine from './SkeletonLine.vue'

withDefaults(defineProps<{ items?: number; columns?: string }>(), { items: 4, columns: 'sm:grid-cols-2' })
</script>

<template>
  <div class="grid gap-5" :class="columns">
    <div v-for="i in items" :key="i" class="space-y-2">
      <SkeletonLine class="h-3 w-20" />
      <SkeletonLine class="h-4" :class="i % 3 === 0 ? 'w-1/2' : i % 2 === 0 ? 'w-2/3' : 'w-5/6'" />
    </div>
  </div>
</template>

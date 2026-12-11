<script setup lang="ts">
import { Card } from 'ornito'
import SkeletonInfoGrid from './SkeletonInfoGrid.vue'
import SkeletonLine from './SkeletonLine.vue'

withDefaults(
  defineProps<{ items?: number; columns?: string; badge?: boolean; paragraph?: boolean; actions?: number }>(),
  { items: 4, columns: 'sm:grid-cols-2', badge: true, paragraph: false, actions: 0 },
)
</script>

<template>
  <Card>
    <div class="space-y-5" role="status" aria-label="Cargando">
      <div class="flex items-start justify-between gap-4">
        <div class="flex-1 space-y-2">
          <SkeletonLine class="h-5 w-1/2" />
          <SkeletonLine class="h-3 w-1/3" />
        </div>
        <SkeletonLine v-if="badge" class="h-6 w-20 rounded-full" />
      </div>
      <SkeletonInfoGrid :items="items" :columns="columns" />
      <div v-if="paragraph" class="space-y-2">
        <SkeletonLine class="h-3 w-full" />
        <SkeletonLine class="h-3 w-11/12" />
        <SkeletonLine class="h-3 w-3/5" />
      </div>
      <div v-if="actions" class="flex justify-end gap-3 border-t border-default-light pt-4 dark:border-default-dark">
        <SkeletonLine v-for="i in actions" :key="i" class="h-10 w-32 rounded-lg" />
      </div>
    </div>
  </Card>
</template>

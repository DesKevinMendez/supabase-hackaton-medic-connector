<script setup lang="ts">
import { Card } from 'ornito'
import SkeletonLine from './SkeletonLine.vue'

withDefaults(defineProps<{ fields?: number; textarea?: boolean }>(), { fields: 4, textarea: false })
</script>

<template>
  <Card>
    <div class="space-y-6" role="status" aria-label="Cargando">
      <div class="space-y-2">
        <SkeletonLine class="h-5 w-1/3" />
        <SkeletonLine class="h-3 w-1/2" />
      </div>
      <div class="grid gap-5 sm:grid-cols-2">
        <div v-for="i in fields" :key="i" class="space-y-2">
          <SkeletonLine class="h-3 w-24" />
          <SkeletonLine class="h-11 w-full rounded-lg" />
        </div>
        <div v-if="textarea" class="space-y-2 sm:col-span-2">
          <SkeletonLine class="h-3 w-32" />
          <SkeletonLine class="h-28 w-full rounded-lg" />
        </div>
      </div>
    </div>
  </Card>
</template>

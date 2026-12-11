<script setup lang="ts">
import { Card } from 'ornito'
import SkeletonLine from './SkeletonLine.vue'

withDefaults(defineProps<{ count?: number }>(), { count: 3 })
</script>

<template>
  <Card v-for="i in count" :key="i">
    <div class="space-y-3" role="status" aria-label="Cargando">
      <SkeletonLine class="h-3 w-1/2" />
      <SkeletonLine class="h-8 w-16" />
      <SkeletonLine class="h-3 w-2/3" />
    </div>
  </Card>
</template>

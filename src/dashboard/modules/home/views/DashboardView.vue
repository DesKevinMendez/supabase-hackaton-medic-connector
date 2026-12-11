<template>
  <div class="space-y-6">
    <ViewHeader :title="`Hola, ${fullName}`" subtitle="Bienvenido a CuidaRed." />
    <Card title="Próximamente" subtitle="Aquí verás tus solicitudes de cuidado y asignaciones.">
      <p class="text-sm text-gray-600 dark:text-gray-400">Aún no hay nada por aquí.</p>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { Card, ViewHeader } from 'ornito'
import { useAuth } from '../../../core/composables/useAuth'

const { fullName } = useAuth()
</script>

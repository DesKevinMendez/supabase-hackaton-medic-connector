<template>
  <div class="space-y-6">
    <ViewHeader :title="`Hola, ${firstName}`" :subtitle="subtitle">
      <template #right>
        <BaseButton v-if="isPatient" size="auto" :icon="IconPlus" class="inline-block" :to="{ name: 'requests.new' }">Nueva solicitud</BaseButton>
        <BaseButton v-else size="auto" :icon="IconSearch" class="inline-block" to="/opportunities">Buscar pacientes</BaseButton>
      </template>
    </ViewHeader>

    <Alert v-if="error" type="danger">{{ error }}</Alert>

    <div class="grid gap-4 sm:grid-cols-3">
      <SkeletonStats v-if="loading" />
      <StatCard v-for="stat in stats" v-else :key="stat.title" :title="stat.title" :value="stat.value" :description="stat.description" />
    </div>

    <div class="grid gap-6 lg:grid-cols-3">
      <Card class="lg:col-span-2" :title="isPatient ? 'Mis solicitudes recientes' : 'Oportunidades recientes'" :subtitle="isPatient ? 'Estado de tus solicitudes de cuidado' : 'Pacientes que buscan cuidado ahora'">
        <template #headerButtons>
          <BaseButton size="small" variant="outline" class="inline-block" :to="isPatient ? '/requests' : '/opportunities'">Ver todas</BaseButton>
        </template>

        <SkeletonList v-if="loading" :rows="4" />
        <div v-else-if="!recent.length" class="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
          {{ isPatient ? 'Aún no has publicado solicitudes.' : 'No hay solicitudes abiertas por ahora.' }}
        </div>
        <ul v-else class="divide-y divide-gray-200 dark:divide-gray-700">
          <li v-for="item in recent" :key="item.id" class="flex flex-wrap items-center justify-between gap-3 py-3">
            <div class="min-w-0">
              <RouterLink
                :to="isPatient ? `/requests/${item.id}` : '/opportunities'"
                class="font-medium text-gray-900 hover:text-primary-700 dark:text-white dark:hover:text-primary-400"
              >
                {{ item.title }}
              </RouterLink>
              <p class="text-sm text-gray-600 dark:text-gray-400">
                {{ item.patient_name }} · {{ item.condition }} · {{ item.city }}
              </p>
              <p class="text-xs text-gray-500 dark:text-gray-400">
                {{ formatDays(item.days_of_week) }} · {{ item.start_time.slice(0, 5) }}–{{ item.end_time.slice(0, 5) }}
              </p>
            </div>
            <Badge :variant="statusVariant[item.status]" text="sm">{{ REQUEST_STATUS_LABELS[item.status] }}</Badge>
          </li>
        </ul>
      </Card>

      <Card title="Accesos rápidos">
        <div class="flex flex-wrap gap-3">
          <BaseButton v-for="link in quickLinks" :key="link.label" size="auto" variant="outline" class="inline-block" :icon="link.icon" :to="link.to">
            {{ link.label }}
          </BaseButton>
        </div>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { SkeletonList, SkeletonStats } from '../../../core/components/skeletons'
import { computed, onMounted, ref } from 'vue'
import { IconClipboardList, IconPlus, IconSearch, IconSend, IconUser, IconUsers } from '@tabler/icons-vue'
import { Alert, Badge, BaseButton, Card, StatCard, ViewHeader } from 'ornito'
import type { BadgeVariant } from 'ornito'
import { useAuth } from '../../../core/composables/useAuth'
import { listAssignedRequests, listMyRequests, listOpenRequests } from '../../../core/api/careRequests'
import { countPendingReceivedApplications, listMyApplications } from '../../../core/api/applications'
import { DAY_LABELS, REQUEST_STATUS_LABELS, type CareRequest, type CareRequestStatus } from '../../../core/types/database'

const { fullName, isPatient } = useAuth()

const firstName = computed(() => fullName.value.split(' ')[0] || '')
const subtitle = computed(() =>
  isPatient.value
    ? 'Publica lo que necesitas y elige al profesional que mejor te convenga.'
    : 'Encuentra pacientes que necesitan tu cuidado y postúlate.',
)

const statusVariant: Record<CareRequestStatus, BadgeVariant> = {
  open: 'info',
  matched: 'success',
  closed: 'neutral',
  cancelled: 'danger',
}

const loading = ref(true)
const error = ref('')
const stats = ref<{ title: string; value: number; description: string }[]>([])
const recent = ref<CareRequest[]>([])

const quickLinks = computed(() =>
  isPatient.value
    ? [
        { label: 'Nueva solicitud', to: '/requests/new', icon: IconPlus },
        { label: 'Mis solicitudes', to: '/requests', icon: IconClipboardList },
        { label: 'Mi perfil', to: '/profile', icon: IconUser },
      ]
    : [
        { label: 'Solicitudes disponibles', to: '/opportunities', icon: IconSearch },
        { label: 'Mis postulaciones', to: '/applications', icon: IconSend },
        { label: 'Mis pacientes', to: '/applications', icon: IconUsers },
        { label: 'Mi perfil profesional', to: '/profile', icon: IconUser },
      ],
)

function formatDays(days: number[]) {
  return days.length ? [...days].sort().map((d) => DAY_LABELS[d]).join(', ') : 'Días por definir'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    if (isPatient.value) {
      const [requests, pending] = await Promise.all([listMyRequests(), countPendingReceivedApplications()])
      stats.value = [
        { title: 'Solicitudes abiertas', value: requests.filter((r) => r.status === 'open').length, description: 'Esperando profesionales' },
        { title: 'Postulaciones por revisar', value: pending, description: 'Profesionales interesados' },
        { title: 'Cuidados asignados', value: requests.filter((r) => r.status === 'matched').length, description: 'Con profesional confirmado' },
      ]
      recent.value = requests.slice(0, 5)
    } else {
      const [open, applications, assigned] = await Promise.all([listOpenRequests(), listMyApplications(), listAssignedRequests()])
      stats.value = [
        { title: 'Oportunidades abiertas', value: open.length, description: 'Pacientes buscando cuidado' },
        { title: 'Postulaciones pendientes', value: applications.filter((a) => a.status === 'pending').length, description: 'Esperando respuesta' },
        { title: 'Pacientes asignados', value: assigned.filter((r) => r.status === 'matched').length, description: 'Cuidados activos' },
      ]
      recent.value = open.slice(0, 5)
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo cargar el resumen.'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

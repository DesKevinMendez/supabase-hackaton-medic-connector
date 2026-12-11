<template>
  <div class="space-y-6">
    <ViewHeader :title="request?.title ?? 'Detalle de solicitud'" subtitle="Revisa el estado y las postulaciones recibidas.">
      <template #right>
        <BaseButton size="auto" variant="outline" :icon="IconArrowLeft" class="inline-block" :to="{ name: 'requests' }">Mis solicitudes</BaseButton>
      </template>
    </ViewHeader>

    <Alert v-if="pageError" type="danger">{{ pageError }}</Alert>

    <template v-if="loading">
      <SkeletonCard :items="9" columns="sm:grid-cols-2 lg:grid-cols-3" paragraph />
      <div class="grid gap-5 xl:grid-cols-2">
        <SkeletonCard v-for="i in 2" :key="i" :items="4" paragraph :actions="2" />
      </div>
    </template>

    <template v-else-if="request">
      <Card :title="request.title" subtitle="Información publicada por el paciente.">
        <template #headerButtons>
          <Badge :variant="statusVariants[request.status]">{{ REQUEST_STATUS_LABELS[request.status] }}</Badge>
        </template>
        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <InfoItem label="Paciente">{{ request.patient_name }}<span v-if="request.patient_age">, {{ request.patient_age }} años</span></InfoItem>
          <InfoItem label="Condición">{{ request.condition }}</InfoItem>
          <InfoItem label="Profesión requerida">{{ request.required_profession ? PROFESSION_LABELS[request.required_profession] : 'Cualquier profesional' }}</InfoItem>
          <InfoItem label="Días">{{ daysLabel(request.days_of_week) }}</InfoItem>
          <InfoItem label="Horario">{{ request.start_time.slice(0, 5) }}–{{ request.end_time.slice(0, 5) }}</InfoItem>
          <InfoItem label="Periodo">{{ formatDate(request.start_date) }}<span v-if="request.end_date"> – {{ formatDate(request.end_date) }}</span></InfoItem>
          <InfoItem label="Ciudad">{{ request.city }}</InfoItem>
          <InfoItem label="Dirección">{{ request.address || 'Se compartirá con el profesional asignado' }}</InfoItem>
          <InfoItem label="Presupuesto por hora">{{ request.budget_per_hour === null ? 'A convenir' : formatMoney(request.budget_per_hour) }}</InfoItem>
          <div class="sm:col-span-2 lg:col-span-3">
            <InfoItem label="Necesidades de cuidado">{{ request.needs }}</InfoItem>
          </div>
        </div>
      </Card>

      <Card v-if="request.status === 'matched' && request.assigned_caregiver" title="Profesional asignado" subtitle="Ya encontraste apoyo para esta solicitud.">
        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <InfoItem label="Nombre">{{ request.assigned_caregiver.full_name }}</InfoItem>
          <InfoItem label="Profesión">{{ request.assigned_caregiver.profession ? PROFESSION_LABELS[request.assigned_caregiver.profession] : 'Profesional de salud' }}</InfoItem>
          <InfoItem label="Experiencia">{{ request.assigned_caregiver.years_experience ?? 'No indicada' }}<span v-if="request.assigned_caregiver.years_experience !== null"> años</span></InfoItem>
          <InfoItem label="Tarifa por hora">{{ request.assigned_caregiver.hourly_rate === null ? 'A convenir' : formatMoney(request.assigned_caregiver.hourly_rate) }}</InfoItem>
          <InfoItem label="Teléfono">
            <a v-if="request.assigned_caregiver.phone" :href="`tel:${request.assigned_caregiver.phone}`" class="font-medium text-primary-700 hover:underline dark:text-primary-400">
              {{ request.assigned_caregiver.phone }}
            </a>
            <span v-else>Sin teléfono registrado</span>
          </InfoItem>
          <InfoItem label="Ciudad">{{ request.assigned_caregiver.city || 'No indicada' }}</InfoItem>
          <div v-if="request.assigned_caregiver.bio" class="sm:col-span-2 lg:col-span-3">
            <InfoItem label="Sobre el profesional">{{ request.assigned_caregiver.bio }}</InfoItem>
          </div>
        </div>
      </Card>

      <Card title="Postulaciones" :subtitle="`${applications.length} profesional${applications.length === 1 ? '' : 'es'} respondió a tu solicitud.`">
        <div v-if="applications.length" class="space-y-4">
          <Card v-for="application in applications" :key="application.id" :title="application.caregiver.full_name" :subtitle="application.caregiver.profession ? PROFESSION_LABELS[application.caregiver.profession] : 'Profesional de salud'">
            <template #headerButtons>
              <Badge :variant="applicationVariants[application.status]">{{ APPLICATION_STATUS_LABELS[application.status] }}</Badge>
            </template>

            <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <InfoItem label="Experiencia">{{ application.caregiver.years_experience ?? 'No indicada' }}<span v-if="application.caregiver.years_experience !== null"> años</span></InfoItem>
              <InfoItem label="Tarifa propuesta">
                {{ application.proposed_rate !== null ? formatMoney(application.proposed_rate) : application.caregiver.hourly_rate !== null ? formatMoney(application.caregiver.hourly_rate) : 'A convenir' }}
              </InfoItem>
              <InfoItem label="Licencia o colegiado">{{ application.caregiver.license_number || 'No indicada' }}</InfoItem>
              <div v-if="application.caregiver.bio" class="sm:col-span-2 lg:col-span-3">
                <InfoItem label="Perfil profesional">{{ application.caregiver.bio }}</InfoItem>
              </div>
              <div v-if="application.message" class="sm:col-span-2 lg:col-span-3">
                <InfoItem label="Mensaje">{{ application.message }}</InfoItem>
              </div>
            </div>

            <div v-if="request.status === 'open' && application.status === 'pending'" class="mt-5 flex flex-col-reverse justify-end gap-3 border-t border-default-light pt-4 dark:border-default-dark sm:flex-row">
              <BaseButton size="auto" variant="outline" :disabled="processing" @click="confirming = { application, action: 'reject' }">Rechazar</BaseButton>
              <BaseButton size="auto" :icon="IconCheck" :disabled="processing" @click="confirming = { application, action: 'accept' }">Aceptar profesional</BaseButton>
            </div>
          </Card>
        </div>
        <div v-else class="rounded-xl border border-dashed border-default-light px-5 py-8 text-center dark:border-default-dark">
          <p class="font-medium text-gray-800 dark:text-gray-200">Aún no hay postulaciones</p>
          <p class="mt-1 text-sm text-gray-600 dark:text-gray-400">Te avisaremos cuando un profesional responda.</p>
        </div>
      </Card>
    </template>

    <ConfirmationModal
      :open="confirming !== null"
      :loading="processing"
      :title="confirming?.action === 'accept' ? 'Aceptar profesional' : 'Rechazar postulación'"
      :subtitle="confirming?.action === 'accept'
        ? `Se asignará a ${confirming?.application.caregiver.full_name} a esta solicitud. Escribe 'Confirmar' para continuar.`
        : `Se rechazará la postulación de ${confirming?.application.caregiver.full_name}. Escribe 'Confirmar' para continuar.`"
      @close="confirming = null"
      @confirm="runApplicationAction"
    />
  </div>
</template>

<script setup lang="ts">
import { SkeletonCard } from '../../../core/components/skeletons'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { IconArrowLeft, IconCheck } from '@tabler/icons-vue'
import {
  Alert,
  Badge,
  BaseButton,
  Card,
  ConfirmationModal,
  InfoItem,
  ViewHeader,
  useMessages,
} from 'ornito'
import type { BadgeVariant } from 'ornito'
import { acceptApplication, listApplicationsForRequest, onApplicationsChange, rejectApplication } from '../../../core/api/applications'
import { getRequest } from '../../../core/api/careRequests'
import type { ApplicationStatus, ApplicationWithCaregiver, CareRequestStatus, CareRequestWithPeople } from '../../../core/types/database'
import { APPLICATION_STATUS_LABELS, DAY_LABELS, PROFESSION_LABELS, REQUEST_STATUS_LABELS } from '../../../core/types/database'

const route = useRoute()
const { pushMessage } = useMessages()
const requestId = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))
const request = ref<CareRequestWithPeople | null>(null)
const applications = ref<ApplicationWithCaregiver[]>([])
const loading = ref(false)
const processing = ref(false)
const pageError = ref('')
const confirming = ref<{ application: ApplicationWithCaregiver; action: 'accept' | 'reject' } | null>(null)
let unsubscribe: (() => void) | null = null

const statusVariants: Record<CareRequestStatus, BadgeVariant> = {
  open: 'info',
  matched: 'success',
  closed: 'neutral',
  cancelled: 'danger',
}
const applicationVariants: Record<ApplicationStatus, BadgeVariant> = {
  pending: 'warning',
  accepted: 'success',
  rejected: 'danger',
  withdrawn: 'neutral',
}

watch(requestId, loadRequest, { immediate: true })
onBeforeUnmount(() => unsubscribe?.())

async function loadRequest(id: string) {
  unsubscribe?.()
  unsubscribe = null
  request.value = null
  applications.value = []
  pageError.value = ''
  if (!id) return

  unsubscribe = onApplicationsChange(id, () => {
    void reloadApplications(id)
  })
  loading.value = true
  try {
    const [requestData, applicationData] = await Promise.all([getRequest(id), listApplicationsForRequest(id)])
    if (requestId.value !== id) return
    request.value = requestData
    applications.value = applicationData
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo cargar la solicitud.'
    pageError.value = message
    pushMessage(message, true)
  } finally {
    if (requestId.value === id) loading.value = false
  }
}

async function reloadApplications(id: string) {
  try {
    const data = await listApplicationsForRequest(id)
    if (requestId.value === id) applications.value = data
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudieron actualizar las postulaciones.'
    pushMessage(message, true)
  }
}

async function runApplicationAction() {
  const action = confirming.value
  if (!action) return
  processing.value = true
  try {
    if (action.action === 'accept') await acceptApplication(action.application.id)
    else await rejectApplication(action.application.id)
    pushMessage(action.action === 'accept' ? 'Profesional asignado a la solicitud.' : 'Postulación rechazada.')
    confirming.value = null
    await loadRequest(requestId.value)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo actualizar la postulación.'
    pushMessage(message, true)
  } finally {
    processing.value = false
  }
}

function daysLabel(days: number[]) {
  return days.map((day) => DAY_LABELS[day]).filter(Boolean).join(', ')
}

function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('es-SV', { dateStyle: 'long' })
}

function formatMoney(value: number) {
  return new Intl.NumberFormat('es-SV', { style: 'currency', currency: 'USD' }).format(value)
}
</script>

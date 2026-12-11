<template>
  <div class="space-y-6">
    <ViewHeader title="Mis postulaciones" subtitle="Sigue tus respuestas y revisa los pacientes que tienes asignados." />
    <Alert v-if="pageError" type="danger">{{ pageError }}</Alert>

    <div v-if="loading" class="grid gap-5 xl:grid-cols-2">
      <SkeletonCard v-for="i in 4" :key="i" :items="4" :actions="1" />
    </div>

    <template v-else>
      <Tabs v-model="activeTab" :tabs="tabs" variant="underline" label="Mis postulaciones y pacientes">
      <template #tab-0>
      <div class="space-y-6 pt-4">
        <Card v-if="applications.length === 0" title="Aún no tienes postulaciones" subtitle="Cuando te postules a una oportunidad, podrás seguirla aquí.">
          <BaseButton size="auto" :icon="IconSearch" class="inline-block" :to="{ name: 'opportunities' }">Buscar solicitudes</BaseButton>
        </Card>
        <div v-else class="grid gap-5 xl:grid-cols-2">
          <Card v-for="application in applications" :key="application.id" :title="application.request.title" :subtitle="`${application.request.city} · ${application.request.condition}`">
            <template #headerButtons>
              <Badge :variant="applicationVariants[application.status]">{{ APPLICATION_STATUS_LABELS[application.status] }}</Badge>
            </template>
            <div class="grid gap-4 sm:grid-cols-2">
              <InfoItem label="Paciente">{{ application.request.patient_name }}</InfoItem>
              <InfoItem label="Fecha de inicio">{{ formatDate(application.request.start_date) }}</InfoItem>
              <InfoItem label="Horario">{{ application.request.start_time.slice(0, 5) }}–{{ application.request.end_time.slice(0, 5) }}</InfoItem>
              <InfoItem label="Tarifa propuesta">{{ application.proposed_rate === null ? 'A convenir' : formatMoney(application.proposed_rate) }}</InfoItem>
              <div v-if="application.message" class="sm:col-span-2">
                <InfoItem label="Tu mensaje">{{ application.message }}</InfoItem>
              </div>
            </div>
            <div v-if="application.status === 'pending'" class="mt-5 flex justify-end border-t border-default-light pt-4 dark:border-default-dark">
              <BaseButton size="auto" variant="outline" :icon="IconX" @click="pendingWithdrawal = application">Retirar postulación</BaseButton>
            </div>
          </Card>
        </div>
      </div>
      </template>

      <template #tab-1>
      <div class="space-y-6 pt-4">
        <Card v-if="assignedRequests.length === 0" title="Aún no tienes pacientes asignados" subtitle="Cuando una familia te acepte, sus datos aparecerán aquí." />
        <div v-else class="grid gap-5 xl:grid-cols-2">
          <Card v-for="request in assignedRequests" :key="request.id" :title="request.patient.full_name" :subtitle="request.title">
            <template #headerButtons>
              <Badge variant="success">Asignado</Badge>
            </template>
            <div class="grid gap-4 sm:grid-cols-2">
              <InfoItem label="Ciudad">{{ request.patient.city || request.city }}</InfoItem>
              <InfoItem label="Teléfono">
                <a v-if="request.patient.phone" :href="`tel:${request.patient.phone}`" class="font-medium text-primary-700 hover:underline dark:text-primary-400">
                  {{ request.patient.phone }}
                </a>
                <span v-else>Sin teléfono registrado</span>
              </InfoItem>
              <InfoItem label="Condición">{{ request.condition }}</InfoItem>
              <InfoItem label="Horario">{{ daysLabel(request.days_of_week) }} · {{ request.start_time.slice(0, 5) }}–{{ request.end_time.slice(0, 5) }}</InfoItem>
              <InfoItem label="Periodo">{{ formatDate(request.start_date) }}<span v-if="request.end_date"> – {{ formatDate(request.end_date) }}</span></InfoItem>
              <InfoItem label="Dirección">{{ request.address || 'Coordina la dirección con el paciente' }}</InfoItem>
              <div class="sm:col-span-2">
                <InfoItem label="Necesidades de cuidado">{{ request.needs }}</InfoItem>
              </div>
            </div>
          </Card>
        </div>
      </div>
      </template>
      </Tabs>
    </template>

    <ConfirmationModal
      :open="pendingWithdrawal !== null"
      :loading="withdrawing"
      title="Retirar postulación"
      :subtitle="`Retirarás tu postulación a “${pendingWithdrawal?.request.title ?? ''}”. Escribe 'Confirmar' para continuar.`"
      @close="pendingWithdrawal = null"
      @confirm="withdraw"
    />
  </div>
</template>

<script setup lang="ts">
import { SkeletonCard } from '../../../core/components/skeletons'
import { onMounted, ref } from 'vue'
import { IconSearch, IconX } from '@tabler/icons-vue'
import {
  Alert,
  Badge,
  BaseButton,
  Card,
  ConfirmationModal,
  InfoItem,
  Tabs,
  ViewHeader,
  useMessages,
} from 'ornito'
import type { BadgeVariant, Tab } from 'ornito'
import { listMyApplications, withdrawApplication } from '../../../core/api/applications'
import { listAssignedRequests } from '../../../core/api/careRequests'
import type { ApplicationStatus, ApplicationWithRequest, CareRequestWithPeople } from '../../../core/types/database'
import { APPLICATION_STATUS_LABELS, DAY_LABELS } from '../../../core/types/database'

const { pushMessage } = useMessages()
const applications = ref<ApplicationWithRequest[]>([])
const assignedRequests = ref<CareRequestWithPeople[]>([])
const loading = ref(false)
const withdrawing = ref(false)
const pageError = ref('')
const activeTab = ref(0)
const pendingWithdrawal = ref<ApplicationWithRequest | null>(null)
const tabs: Tab[] = [
  { id: 'applications', label: 'Postulaciones' },
  { id: 'patients', label: 'Mis pacientes' },
]
const applicationVariants: Record<ApplicationStatus, BadgeVariant> = {
  pending: 'warning',
  accepted: 'success',
  rejected: 'danger',
  withdrawn: 'neutral',
}

onMounted(loadData)

async function loadData() {
  loading.value = true
  pageError.value = ''
  try {
    const [applicationData, assignedData] = await Promise.all([listMyApplications(), listAssignedRequests()])
    applications.value = applicationData
    assignedRequests.value = assignedData
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo cargar tu actividad.'
    pageError.value = message
    pushMessage(message, true)
  } finally {
    loading.value = false
  }
}

async function withdraw() {
  if (!pendingWithdrawal.value) return
  withdrawing.value = true
  try {
    await withdrawApplication(pendingWithdrawal.value.id)
    pushMessage('Postulación retirada.')
    pendingWithdrawal.value = null
    applications.value = await listMyApplications()
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo retirar la postulación.'
    pushMessage(message, true)
  } finally {
    withdrawing.value = false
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

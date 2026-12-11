<template>
  <div class="space-y-6">
    <ViewHeader title="Solicitudes disponibles" subtitle="Encuentra familias que necesitan apoyo de cuidado en tu ciudad." />

    <Alert v-if="pageError" type="danger">{{ pageError }}</Alert>

    <Card title="Buscar oportunidades" subtitle="Filtra por necesidad o ciudad para encontrar un buen ajuste.">
      <Form class="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end" @submit="applyFilters">
        <FormInput id="request-search" v-model="filterForm.search" name="search" label="Buscar" placeholder="Condición, necesidad o título" />
        <FormInput id="request-city" v-model="filterForm.city" name="city" label="Ciudad" placeholder="Ej. Santa Tecla" />
        <BaseButton type="submit" size="auto" :icon="IconSearch" :loading="loading">Buscar</BaseButton>
      </Form>
    </Card>

    <div v-if="loading" class="grid gap-5 xl:grid-cols-2">
      <SkeletonCard v-for="i in 4" :key="i" :items="5" paragraph :actions="2" />
    </div>
    <Card v-else-if="requests.length === 0" title="No encontramos solicitudes" subtitle="Prueba con otros términos o vuelve más tarde.">
      <p class="text-sm text-gray-600 dark:text-gray-400">Las solicitudes abiertas aparecerán aquí cuando las familias publiquen una necesidad.</p>
    </Card>
    <div v-else class="grid gap-5 xl:grid-cols-2">
      <Card v-for="request in requests" :key="request.id" :title="request.title" :subtitle="`${request.city} · ${request.patient_age ? `${request.patient_age} años` : 'Edad no indicada'}`">
        <template #headerButtons>
          <Badge v-if="hasApplied(request.id)" variant="success">Ya te postulaste</Badge>
          <Badge v-else variant="info">Abierta</Badge>
        </template>
        <div class="space-y-4">
          <div class="grid gap-4 sm:grid-cols-2">
            <InfoItem label="Condición">{{ request.condition }}</InfoItem>
            <InfoItem label="Profesión solicitada">{{ request.required_profession ? PROFESSION_LABELS[request.required_profession] : 'Cualquier profesional' }}</InfoItem>
            <InfoItem label="Horario">{{ daysLabel(request.days_of_week) }} · {{ request.start_time.slice(0, 5) }}–{{ request.end_time.slice(0, 5) }}</InfoItem>
            <InfoItem label="Inicio">{{ formatDate(request.start_date) }}</InfoItem>
            <InfoItem label="Presupuesto por hora">{{ request.budget_per_hour === null ? 'A convenir' : formatMoney(request.budget_per_hour) }}</InfoItem>
          </div>
          <p class="line-clamp-3 text-sm leading-6 text-gray-700 dark:text-gray-300">{{ request.needs }}</p>
          <div class="flex flex-col-reverse justify-end gap-3 border-t border-default-light pt-4 dark:border-default-dark sm:flex-row">
            <BaseButton size="auto" variant="outline" @click="showDetails(request)">Ver detalle</BaseButton>
            <BaseButton size="auto" :disabled="hasApplied(request.id)" :icon="IconSend" @click="openApplication(request)">
              {{ hasApplied(request.id) ? 'Ya te postulaste' : 'Postularme' }}
            </BaseButton>
          </div>
        </div>
      </Card>
    </div>

    <Modal :open="detailsOpen" :title="selectedRequest?.title" subtitle="Detalles de esta oportunidad" size="lg" @close="detailsOpen = false">
      <div v-if="selectedRequest" class="space-y-5">
        <div class="grid gap-4 sm:grid-cols-2">
          <InfoItem label="Paciente">{{ selectedRequest.patient_name }}<span v-if="selectedRequest.patient_age">, {{ selectedRequest.patient_age }} años</span></InfoItem>
          <InfoItem label="Ciudad">{{ selectedRequest.city }}</InfoItem>
          <InfoItem label="Condición">{{ selectedRequest.condition }}</InfoItem>
          <InfoItem label="Profesión requerida">{{ selectedRequest.required_profession ? PROFESSION_LABELS[selectedRequest.required_profession] : 'Cualquier profesional' }}</InfoItem>
          <InfoItem label="Días y horario">{{ daysLabel(selectedRequest.days_of_week) }} · {{ selectedRequest.start_time.slice(0, 5) }}–{{ selectedRequest.end_time.slice(0, 5) }}</InfoItem>
          <InfoItem label="Periodo">{{ formatDate(selectedRequest.start_date) }}<span v-if="selectedRequest.end_date"> – {{ formatDate(selectedRequest.end_date) }}</span></InfoItem>
          <InfoItem label="Presupuesto">{{ selectedRequest.budget_per_hour === null ? 'A convenir' : `${formatMoney(selectedRequest.budget_per_hour)} por hora` }}</InfoItem>
        </div>
        <InfoItem label="Necesidades de cuidado">{{ selectedRequest.needs }}</InfoItem>
        <p class="text-xs text-gray-500 dark:text-gray-400">La dirección del paciente se comparte después de que la familia te asigne a la solicitud.</p>
        <div class="flex justify-end gap-3 border-t border-default-light pt-4 dark:border-default-dark">
          <BaseButton size="auto" variant="outline" @click="detailsOpen = false">Cerrar</BaseButton>
          <BaseButton size="auto" :disabled="hasApplied(selectedRequest.id)" :icon="IconSend" @click="openApplication(selectedRequest)">
            {{ hasApplied(selectedRequest.id) ? 'Ya te postulaste' : 'Postularme' }}
          </BaseButton>
        </div>
      </div>
    </Modal>

    <Modal :open="applicationOpen" :title="`Postularme a ${selectedRequest?.title ?? 'solicitud'}`" subtitle="Comparte un mensaje y tu tarifa propuesta." size="lg" @close="closeApplication">
      <Form class="space-y-5" @submit="submitApplication">
        <FormTextarea id="application-message" v-model="applicationForm.message" name="message" label="Mensaje para la familia" placeholder="Cuéntales por qué eres una buena opción para este cuidado…" rows="4" :max-length="1000" />
        <FormInput id="application-rate" v-model="applicationForm.rate" name="proposed_rate" type="number" label="Tarifa propuesta por hora (USD)" min="0" step="0.01" placeholder="Opcional" />
        <div class="flex flex-col-reverse justify-end gap-3 border-t border-default-light pt-4 sm:flex-row dark:border-default-dark">
          <BaseButton size="auto" variant="outline" :disabled="submitting" @click="closeApplication">Cancelar</BaseButton>
          <BaseButton type="submit" size="auto" :loading="submitting" :icon="IconSend">Enviar postulación</BaseButton>
        </div>
      </Form>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { SkeletonCard } from '../../../core/components/skeletons'
import { onMounted, reactive, ref } from 'vue'
import { Form } from 'vee-validate'
import { IconSearch, IconSend } from '@tabler/icons-vue'
import {
  Alert,
  Badge,
  BaseButton,
  Card,
  FormInput,
  FormTextarea,
  InfoItem,
  Modal,
  ViewHeader,
  useMessages,
} from 'ornito'
import { applyToRequest, listMyApplications } from '../../../core/api/applications'
import { listOpenRequests } from '../../../core/api/careRequests'
import type { ApplicationWithRequest, CareRequestWithPeople } from '../../../core/types/database'
import { DAY_LABELS, PROFESSION_LABELS } from '../../../core/types/database'

const { pushMessage } = useMessages()
const requests = ref<CareRequestWithPeople[]>([])
const myApplications = ref<ApplicationWithRequest[]>([])
const loading = ref(false)
const submitting = ref(false)
const pageError = ref('')
const selectedRequest = ref<CareRequestWithPeople | null>(null)
const detailsOpen = ref(false)
const applicationOpen = ref(false)
const filterForm = reactive({ search: '', city: '' })
const appliedFilters = reactive({ search: '', city: '' })
const applicationForm = reactive({ message: '', rate: '' })

onMounted(() => loadData())

async function loadData() {
  loading.value = true
  pageError.value = ''
  try {
    const [requestData, applicationData] = await Promise.all([
      listOpenRequests({ search: appliedFilters.search || undefined, city: appliedFilters.city || undefined }),
      listMyApplications(),
    ])
    requests.value = requestData
    myApplications.value = applicationData
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudieron cargar las solicitudes disponibles.'
    pageError.value = message
    pushMessage(message, true)
  } finally {
    loading.value = false
  }
}

async function applyFilters() {
  appliedFilters.search = filterForm.search.trim()
  appliedFilters.city = filterForm.city.trim()
  await loadData()
}

function hasApplied(requestId: string) {
  return myApplications.value.some((application) => application.request_id === requestId)
}

function showDetails(request: CareRequestWithPeople) {
  selectedRequest.value = request
  detailsOpen.value = true
}

function openApplication(request: CareRequestWithPeople) {
  if (hasApplied(request.id)) return
  selectedRequest.value = request
  applicationForm.message = ''
  applicationForm.rate = ''
  detailsOpen.value = false
  applicationOpen.value = true
}

function closeApplication() {
  if (submitting.value) return
  applicationOpen.value = false
}

async function submitApplication() {
  if (!selectedRequest.value) return
  submitting.value = true
  try {
    await applyToRequest(selectedRequest.value.id, {
      message: applicationForm.message.trim() || undefined,
      proposed_rate: applicationForm.rate === '' ? null : Number(applicationForm.rate),
    })
    pushMessage('Tu postulación fue enviada.')
    applicationOpen.value = false
    await loadData()
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo enviar tu postulación.'
    pageError.value = message
    pushMessage(message, true)
  } finally {
    submitting.value = false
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

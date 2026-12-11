<template>
  <div class="space-y-6">
    <ViewHeader
      :title="isForm ? (isEditing ? 'Editar solicitud' : 'Nueva solicitud') : 'Mis solicitudes'"
      :subtitle="isForm ? 'Cuéntanos qué tipo de cuidado necesita tu familia.' : 'Administra las solicitudes de cuidado que has publicado.'"
    >
      <template #right>
        <BaseButton v-if="!isForm" size="auto" :icon="IconPlus" @click="router.push({ name: 'requests.new' })">
          Nueva solicitud
        </BaseButton>
        <BaseButton v-else size="auto" variant="outline" :icon="IconArrowLeft" @click="router.push({ name: 'requests' })">
          Volver
        </BaseButton>
      </template>
    </ViewHeader>

    <Alert v-if="pageError" type="danger">{{ pageError }}</Alert>

    <template v-if="!isForm">
      <Card v-if="loading" title="Cargando solicitudes…">
        <p class="text-sm text-gray-600 dark:text-gray-400">Estamos buscando tus solicitudes.</p>
      </Card>
      <Card v-else-if="requests.length === 0" title="Aún no tienes solicitudes" subtitle="Publica tu primera solicitud para encontrar el apoyo que necesitas.">
        <BaseButton size="auto" :icon="IconPlus" @click="router.push({ name: 'requests.new' })">Crear solicitud</BaseButton>
      </Card>
      <Card v-else>
        <DataTable :columns="columns" :data="requests" :show-search="false" actions-label="Acciones">
          <template #status="{ row }">
            <Badge :variant="statusVariants[row.status]">{{ REQUEST_STATUS_LABELS[row.status] }}</Badge>
          </template>
          <template #actions="{ row }">
            <div class="flex items-center gap-2">
              <IconButton
                :icon="IconEye"
                color="primary"
                :to="{ name: 'requests.detail', params: { id: row.id } }"
                aria-label="Ver detalle de solicitud"
              />
              <IconButton
                v-if="row.status === 'open'"
                :icon="IconEdit"
                color="primary"
                aria-label="Editar solicitud"
                @click="router.push({ name: 'requests.edit', params: { id: row.id } })"
              />
              <IconButton
                v-if="row.status === 'open'"
                :icon="IconX"
                color="danger"
                outline
                aria-label="Cancelar solicitud"
                @click="pendingCancellation = row"
              />
              <span v-if="row.status !== 'open'" class="text-sm text-gray-500 dark:text-gray-400">Sin acciones</span>
            </div>
          </template>
        </DataTable>
      </Card>
    </template>

    <Form v-else class="space-y-6" @submit="saveRequest">
      <Card title="Datos de la persona" subtitle="Información básica para que el profesional conozca el caso.">
        <div class="grid gap-5 md:grid-cols-2">
          <FormInput id="request-title" v-model="form.title" name="title" label="Título de la solicitud" placeholder="Acompañamiento para adulto mayor" :rules="rules.title" />
          <FormInput id="patient-name" v-model="form.patient_name" name="patient_name" label="Nombre del paciente" placeholder="Nombre completo" :rules="rules.patient_name" />
          <FormInput id="patient-age" v-model="form.patient_age" name="patient_age" type="number" label="Edad del paciente" min="0" max="120" :rules="rules.patient_age" />
          <FormSelect id="required-profession" v-model="form.required_profession" name="required_profession" label="Profesión requerida" :options="professionOptions" placeholder="Cualquier profesional" />
          <FormInput id="condition" v-model="form.condition" name="condition" label="Enfermedad o condición" placeholder="Ej. recuperación posoperatoria" :rules="rules.condition" />
          <FormTextarea id="needs" v-model="form.needs" name="needs" label="Necesidades de cuidado" placeholder="Describe el apoyo que necesita…" rows="4" :rules="rules.needs" />
        </div>
      </Card>

      <Card title="Horario y ubicación" subtitle="Indica cuándo y dónde se necesita el servicio.">
        <div class="space-y-5">
          <fieldset>
            <legend class="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">Días de la semana</legend>
            <div class="flex flex-wrap gap-2" role="group" aria-label="Días de atención">
              <BaseButton
                v-for="(day, index) in DAY_LABELS"
                :key="day"
                size="small"
                :variant="form.days_of_week.includes(index) ? 'primary' : 'outline'"
                :aria-pressed="form.days_of_week.includes(index)"
                @click.prevent="toggleDay(index)"
              >
                {{ day }}
              </BaseButton>
            </div>
            <p v-if="daysError" class="mt-2 text-sm text-error-600 dark:text-error-400">{{ daysError }}</p>
          </fieldset>

          <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <FormInput id="start-time" v-model="form.start_time" name="start_time" type="time" label="Hora de inicio" :rules="rules.start_time" />
            <FormInput id="end-time" v-model="form.end_time" name="end_time" type="time" label="Hora de fin" :rules="rules.end_time" />
            <FormInput id="start-date" v-model="form.start_date" name="start_date" type="date" label="Fecha de inicio" :rules="rules.start_date" />
            <FormInput id="end-date" v-model="form.end_date" name="end_date" type="date" label="Fecha de fin (opcional)" />
            <FormInput id="city" v-model="form.city" name="city" label="Ciudad" placeholder="San Salvador" :rules="rules.city" />
            <FormInput id="address" v-model="form.address" name="address" label="Dirección (opcional)" placeholder="Colonia, calle o referencia" />
            <FormInput id="budget" v-model="form.budget_per_hour" name="budget_per_hour" type="number" label="Presupuesto por hora (USD)" min="0" step="0.01" placeholder="Ej. 12.00" />
          </div>
        </div>
      </Card>

      <div class="flex flex-col-reverse justify-end gap-3 sm:flex-row">
        <BaseButton variant="outline" size="auto" :disabled="saving" @click="router.push({ name: 'requests' })">Cancelar</BaseButton>
        <BaseButton type="submit" size="auto" :loading="saving">{{ isEditing ? 'Guardar cambios' : 'Publicar solicitud' }}</BaseButton>
      </div>
    </Form>

    <ConfirmationModal
      :open="pendingCancellation !== null"
      :loading="cancelling"
      title="Cancelar solicitud"
      :subtitle="`Se cancelará “${pendingCancellation?.title ?? ''}”. Escribe 'Confirmar' para continuar.`"
      @close="pendingCancellation = null"
      @confirm="cancelRequest"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { Form } from 'vee-validate'
import { useRoute, useRouter } from 'vue-router'
import { IconArrowLeft, IconEdit, IconEye, IconPlus, IconX } from '@tabler/icons-vue'
import {
  Alert,
  Badge,
  BaseButton,
  Card,
  ConfirmationModal,
  DataTable,
  FormInput,
  FormSelect,
  FormTextarea,
  IconButton,
  ViewHeader,
  useMessages,
  yup,
} from 'ornito'
import type { BadgeVariant, TableField } from 'ornito'
import { createRequest, getRequest, listMyRequests, setRequestStatus, updateRequest } from '../../../core/api/careRequests'
import type { CareRequestInput, CareRequestStatus, CareRequestWithPeople, CaregiverProfession } from '../../../core/types/database'
import { DAY_LABELS, PROFESSION_LABELS, REQUEST_STATUS_LABELS } from '../../../core/types/database'

const route = useRoute()
const router = useRouter()
const { pushMessage } = useMessages()

const requests = ref<CareRequestWithPeople[]>([])
const loading = ref(false)
const saving = ref(false)
const cancelling = ref(false)
const pageError = ref('')
const daysError = ref('')
const pendingCancellation = ref<CareRequestWithPeople | null>(null)

const isForm = computed(() => route.name !== 'requests')
const isEditing = computed(() => route.name === 'requests.edit')
const requestId = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))

type RequestForm = Omit<CareRequestInput, 'required_profession' | 'patient_age' | 'budget_per_hour'> & {
  required_profession: CaregiverProfession | ''
  patient_age: number | string | null
  budget_per_hour: number | string | null
}

const emptyForm = (): RequestForm => ({
  title: '',
  patient_name: '',
  patient_age: null,
  condition: '',
  needs: '',
  required_profession: '',
  days_of_week: [],
  start_time: '08:00',
  end_time: '17:00',
  start_date: '',
  end_date: null,
  city: '',
  address: null,
  budget_per_hour: null,
})
const form = reactive(emptyForm())

const professionOptions = [
  { value: '', label: 'Cualquier profesional' },
  ...Object.entries(PROFESSION_LABELS).map(([value, label]) => ({ value, label })),
]
const statusVariants: Record<CareRequestStatus, BadgeVariant> = {
  open: 'info',
  matched: 'success',
  closed: 'neutral',
  cancelled: 'danger',
}
const columns: TableField<CareRequestWithPeople>[] = [
  { label: 'Solicitud', key: 'title' },
  { label: 'Condición', key: 'condition' },
  { label: 'Ciudad', key: 'city' },
  { label: 'Inicio', key: 'start_date' },
  { label: 'Estado', key: 'status', slot: 'status' },
  { label: 'Acciones', key: 'id', slot: 'actions' },
]

const rules = {
  title: yup.string().required('El título es requerido.').max(120, 'Usa máximo 120 caracteres.'),
  patient_name: yup.string().required('El nombre del paciente es requerido.'),
  patient_age: yup.number().nullable().transform((value, originalValue) => (originalValue === '' ? null : value)).min(0, 'La edad no puede ser negativa.').max(120, 'Ingresa una edad válida.'),
  condition: yup.string().required('La enfermedad o condición es requerida.'),
  needs: yup.string().required('Describe las necesidades de cuidado.'),
  start_time: yup.string().required('La hora de inicio es requerida.'),
  end_time: yup.string().required('La hora de fin es requerida.'),
  start_date: yup.string().required('La fecha de inicio es requerida.'),
  city: yup.string().required('La ciudad es requerida.'),
}

watch(() => route.fullPath, loadView, { immediate: true })

async function loadView() {
  pageError.value = ''
  daysError.value = ''
  if (isForm.value && !isEditing.value) {
    Object.assign(form, emptyForm())
    return
  }

  loading.value = true
  try {
    if (isForm.value) {
      const request = await getRequest(requestId.value)
      if (request.status !== 'open') {
        pushMessage('Solo puedes editar solicitudes abiertas.', true)
        await router.replace({ name: 'requests' })
        return
      }
      Object.assign(form, {
        title: request.title,
        patient_name: request.patient_name,
        patient_age: request.patient_age,
        condition: request.condition,
        needs: request.needs,
        required_profession: request.required_profession ?? '',
        days_of_week: [...request.days_of_week],
        start_time: request.start_time.slice(0, 5),
        end_time: request.end_time.slice(0, 5),
        start_date: request.start_date,
        end_date: request.end_date,
        city: request.city,
        address: request.address,
        budget_per_hour: request.budget_per_hour,
      })
    } else {
      requests.value = await listMyRequests()
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo cargar la información.'
    pageError.value = message
    pushMessage(message, true)
  } finally {
    loading.value = false
  }
}

function toggleDay(day: number) {
  form.days_of_week = form.days_of_week.includes(day)
    ? form.days_of_week.filter((selected) => selected !== day)
    : [...form.days_of_week, day].sort((a, b) => a - b)
  if (form.days_of_week.length) daysError.value = ''
}

async function saveRequest() {
  if (form.days_of_week.length === 0) {
    daysError.value = 'Selecciona al menos un día de atención.'
    return
  }
  daysError.value = ''
  saving.value = true
  try {
    const payload: CareRequestInput = {
      ...form,
      required_profession: form.required_profession || null,
      patient_age: form.patient_age === '' || form.patient_age === null ? null : Number(form.patient_age),
      start_time: form.start_time.length === 5 ? `${form.start_time}:00` : form.start_time,
      end_time: form.end_time.length === 5 ? `${form.end_time}:00` : form.end_time,
      end_date: form.end_date || null,
      address: form.address || null,
      budget_per_hour: form.budget_per_hour === '' || form.budget_per_hour === null ? null : Number(form.budget_per_hour),
    }
    if (isEditing.value) await updateRequest(requestId.value, payload)
    else await createRequest(payload)
    pushMessage(isEditing.value ? 'Solicitud actualizada.' : 'Solicitud publicada.')
    await router.push({ name: 'requests' })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo guardar la solicitud.'
    pageError.value = message
    pushMessage(message, true)
  } finally {
    saving.value = false
  }
}

async function cancelRequest() {
  if (!pendingCancellation.value) return
  cancelling.value = true
  try {
    await setRequestStatus(pendingCancellation.value.id, 'cancelled')
    pushMessage('Solicitud cancelada.')
    pendingCancellation.value = null
    requests.value = await listMyRequests()
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo cancelar la solicitud.'
    pushMessage(message, true)
  } finally {
    cancelling.value = false
  }
}
</script>

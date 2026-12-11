<template>
  <div class="space-y-6">
    <ViewHeader title="Mi perfil" subtitle="Mantén tus datos actualizados para coordinar el cuidado.">
      <template #right>
        <Badge v-if="profile" variant="info">{{ isCaregiver ? 'Profesional de salud' : 'Paciente o familiar' }}</Badge>
      </template>
    </ViewHeader>

    <Alert v-if="pageError" type="danger">{{ pageError }}</Alert>
    <div v-if="loading" class="space-y-6">
      <SkeletonForm :fields="3" />
      <SkeletonForm v-if="isCaregiver" :fields="4" textarea />
    </div>

    <Form v-else class="space-y-6" @submit="saveProfile">
      <Card title="Información personal" subtitle="Estos datos ayudan a las personas a comunicarse contigo.">
        <div class="grid gap-5 sm:grid-cols-2">
          <FormInput id="profile-name" v-model="form.full_name" name="full_name" label="Nombre completo" placeholder="Nombre y apellido" :rules="rules.full_name" autocomplete="name" />
          <FormInput id="profile-phone" v-model="form.phone" name="phone" type="tel" label="Teléfono" placeholder="+503 7000 0000" autocomplete="tel" />
          <FormInput id="profile-city" v-model="form.city" name="city" label="Ciudad" placeholder="San Salvador" autocomplete="address-level2" />
        </div>
      </Card>

      <Card v-if="isCaregiver" title="Perfil profesional" subtitle="Comparte tu experiencia y condiciones de servicio.">
        <div class="grid gap-5 sm:grid-cols-2">
          <FormSelect id="profile-profession" v-model="form.profession" name="profession" label="Profesión" :options="professionOptions" placeholder="Selecciona tu profesión" :rules="rules.profession" />
          <FormInput id="profile-license" v-model="form.license_number" name="license_number" label="Número de colegiado o licencia" placeholder="Número de registro profesional" />
          <FormInput id="profile-experience" v-model="form.years_experience" name="years_experience" type="number" label="Años de experiencia" min="0" max="80" placeholder="Ej. 5" />
          <FormInput id="profile-rate" v-model="form.hourly_rate" name="hourly_rate" type="number" label="Tarifa por hora (USD)" min="0" step="0.01" placeholder="Ej. 12.00" />
          <div class="sm:col-span-2">
            <FormTextarea id="profile-bio" v-model="form.bio" name="bio" label="Presentación profesional" placeholder="Cuéntales a las familias sobre tu experiencia y tu forma de cuidar…" rows="5" :max-length="600" />
          </div>
        </div>
      </Card>

      <div class="flex justify-end">
        <BaseButton type="submit" size="auto" :loading="saving">Guardar perfil</BaseButton>
      </div>
    </Form>
  </div>
</template>

<script setup lang="ts">
import { SkeletonForm } from '../../../core/components/skeletons'
import { computed, onMounted, reactive, ref } from 'vue'
import { Form } from 'vee-validate'
import {
  Alert,
  Badge,
  BaseButton,
  Card,
  FormInput,
  FormSelect,
  FormTextarea,
  ViewHeader,
  useMessages,
  yup,
} from 'ornito'
import { getMyProfile, updateMyProfile } from '../../../core/api/profiles'
import type { CaregiverProfession, Profile } from '../../../core/types/database'
import { PROFESSION_LABELS } from '../../../core/types/database'

interface ProfileForm {
  full_name: string
  phone: string
  city: string
  profession: CaregiverProfession | ''
  license_number: string
  years_experience: string
  hourly_rate: string
  bio: string
}

const { pushMessage } = useMessages()
const profile = ref<Profile | null>(null)
const loading = ref(true)
const saving = ref(false)
const pageError = ref('')
const isCaregiver = computed(() => profile.value?.role === 'caregiver')
const form = reactive<ProfileForm>({
  full_name: '',
  phone: '',
  city: '',
  profession: '',
  license_number: '',
  years_experience: '',
  hourly_rate: '',
  bio: '',
})

const professionOptions = Object.entries(PROFESSION_LABELS).map(([value, label]) => ({ value, label }))
const rules = {
  full_name: yup.string().required('El nombre completo es requerido.'),
  profession: yup.string().when([], {
    is: () => isCaregiver.value,
    then: (schema) => schema.required('Selecciona tu profesión.'),
    otherwise: (schema) => schema,
  }),
}

onMounted(loadProfile)

async function loadProfile() {
  loading.value = true
  pageError.value = ''
  try {
    const data = await getMyProfile()
    profile.value = data
    Object.assign(form, {
      full_name: data.full_name,
      phone: data.phone ?? '',
      city: data.city ?? '',
      profession: data.profession ?? '',
      license_number: data.license_number ?? '',
      years_experience: data.years_experience === null ? '' : String(data.years_experience),
      hourly_rate: data.hourly_rate === null ? '' : String(data.hourly_rate),
      bio: data.bio ?? '',
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo cargar tu perfil.'
    pageError.value = message
    pushMessage(message, true)
  } finally {
    loading.value = false
  }
}

async function saveProfile() {
  saving.value = true
  pageError.value = ''
  try {
    const changes = {
      full_name: form.full_name.trim(),
      phone: form.phone.trim() || null,
      city: form.city.trim() || null,
      ...(isCaregiver.value
        ? {
            profession: form.profession || null,
            license_number: form.license_number.trim() || null,
            years_experience: form.years_experience === '' ? null : Number(form.years_experience),
            hourly_rate: form.hourly_rate === '' ? null : Number(form.hourly_rate),
            bio: form.bio.trim() || null,
          }
        : {}),
    }
    profile.value = await updateMyProfile(changes)
    pushMessage('Perfil actualizado.')
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo guardar tu perfil.'
    pageError.value = message
    pushMessage(message, true)
  } finally {
    saving.value = false
  }
}
</script>

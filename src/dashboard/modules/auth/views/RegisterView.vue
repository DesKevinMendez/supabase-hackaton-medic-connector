<template>
  <Card class="w-full max-w-md">
    <div class="mb-8 text-center">
      <h1 class="mb-2 text-3xl font-bold text-gray-900 dark:text-white">Crear cuenta</h1>
      <p class="text-sm text-gray-600 dark:text-gray-400">Busca cuidado o ofrece tus servicios</p>
    </div>

    <WarningAlert v-if="generalError" class="mb-6">{{ generalError }}</WarningAlert>
    <Alert v-if="confirmationSent" type="success" class="mb-6">
      Te enviamos un correo para confirmar tu cuenta.
    </Alert>

    <Form v-else class="space-y-6" @submit="submit">
      <FormSelect id="role" v-model="form.role" name="role" label="Tipo de cuenta" :options="roleOptions" :rules="requiredRule" />
      <FormInput
        id="full_name"
        v-model="form.fullName"
        name="full_name"
        label="Nombre completo"
        placeholder="María Pérez"
        autocomplete="name"
        :left-icon="IconUser"
        :rules="requiredRule"
      />
      <FormInput
        id="email"
        v-model="form.email"
        name="email"
        type="email"
        label="Correo electrónico"
        placeholder="usuario@ejemplo.com"
        autocomplete="email"
        :left-icon="IconMail"
        :rules="emailRules"
      />
      <FormInput
        id="password"
        v-model="form.password"
        name="password"
        type="password"
        label="Contraseña"
        placeholder="Mínimo 6 caracteres"
        autocomplete="new-password"
        :left-icon="IconLock"
        :rules="passwordRules"
      />
      <BaseButton type="submit" :loading="submitting">Crear cuenta</BaseButton>
    </Form>

    <p class="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
      ¿Ya tienes cuenta?
      <RouterLink :to="{ name: 'login' }" class="font-medium text-primary-700 hover:text-primary-800 dark:text-primary-400">
        Inicia sesión
      </RouterLink>
    </p>
  </Card>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Form } from 'vee-validate'
import { IconLock, IconMail, IconUser } from '@tabler/icons-vue'
import { Alert, BaseButton, Card, FormInput, FormSelect, WarningAlert, yup } from 'ornito'
import { useAuth, type UserRole } from '../../../core/composables/useAuth'

const roleOptions = [
  { value: 'patient', label: 'Soy paciente o familiar: busco cuidado' },
  { value: 'caregiver', label: 'Soy médico/enfermero: ofrezco cuidados' },
]
const requiredRule = yup.string().required('Este campo es requerido')
const emailRules = yup.string().required('El correo electrónico es requerido').email('Debe ser un correo válido')
const passwordRules = yup.string().required('La contraseña es requerida').min(6, 'Mínimo 6 caracteres')

const route = useRoute()
const router = useRouter()
const { signUp } = useAuth()
const initialRole: UserRole = route.query.rol === 'profesional' ? 'caregiver' : 'patient'
const form = reactive({ role: initialRole, fullName: '', email: '', password: '' })
const submitting = ref(false)
const generalError = ref('')
const confirmationSent = ref(false)

async function submit() {
  submitting.value = true
  generalError.value = ''
  try {
    const { needsConfirmation } = await signUp(form)
    if (needsConfirmation) confirmationSent.value = true
    else await router.push({ name: 'dashboard' })
  } catch (error) {
    generalError.value = error instanceof Error ? error.message : 'No se pudo crear la cuenta.'
  } finally {
    submitting.value = false
  }
}
</script>

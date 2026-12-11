<template>
  <Card class="w-full max-w-md">
    <div class="mb-8 text-center">
      <h1 class="mb-2 text-3xl font-bold text-gray-900 dark:text-white">Iniciar sesión</h1>
      <p class="text-sm text-gray-600 dark:text-gray-400">Accede a tu cuenta de MediConnector</p>
    </div>

    <WarningAlert v-if="generalError" class="mb-6">{{ generalError }}</WarningAlert>

    <Form class="space-y-6" @submit="submit">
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
        placeholder="Contraseña"
        autocomplete="current-password"
        :left-icon="IconLock"
        :rules="passwordRules"
      />
      <BaseButton type="submit" :loading="submitting">Iniciar sesión</BaseButton>
    </Form>

    <p class="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
      ¿No tienes cuenta?
      <RouterLink :to="{ name: 'register' }" class="font-medium text-primary-700 hover:text-primary-800 dark:text-primary-400">
        Regístrate
      </RouterLink>
    </p>
  </Card>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Form } from 'vee-validate'
import { IconLock, IconMail } from '@tabler/icons-vue'
import { BaseButton, Card, FormInput, WarningAlert, yup } from 'ornito'
import { useAuth } from '../../../core/composables/useAuth'

const emailRules = yup.string().required('El correo electrónico es requerido').email('Debe ser un correo válido')
const passwordRules = yup.string().required('La contraseña es requerida')

const route = useRoute()
const router = useRouter()
const { signIn } = useAuth()
const form = reactive({ email: '', password: '' })
const submitting = ref(false)
const generalError = ref('')

async function submit() {
  submitting.value = true
  generalError.value = ''
  try {
    await signIn(form.email, form.password)
    const redirect = route.query.redirect
    await router.push(typeof redirect === 'string' && redirect.startsWith('/') ? redirect : { name: 'dashboard' })
  } catch (error) {
    generalError.value = error instanceof Error && error.message === 'Invalid login credentials'
      ? 'Correo o contraseña incorrectos'
      : 'No se pudo iniciar sesión. Intenta de nuevo.'
  } finally {
    submitting.value = false
  }
}
</script>

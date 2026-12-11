<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconLayoutDashboard, IconLogout, IconClipboardList, IconUser, IconSearch, IconClipboardCheck } from '@tabler/icons-vue'
import { Navbar, Sidebar, SnackBar, UserProfileDropdown, useSidebar } from 'ornito'
import type { DropdownMenuItem, RoutesLink } from 'ornito'
import { useAuth } from '../core/composables/useAuth'

const route = useRoute()
const router = useRouter()
const { isCollapsed, toggleCollapse } = useSidebar()
const { fullName, initials, role, signOut } = useAuth()
const mobileOpen = ref(false)
const appVersion = '0.1.0'
const logo = '/favicon.svg'

// Las vistas nuevas se agregan aquí (y en router/index.ts).
const menu = computed<RoutesLink[]>(() => [
  { route: '/', name: 'Inicio', icon: IconLayoutDashboard },
  ...(role.value === 'patient' ? [{ route: '/requests', name: 'Mis solicitudes', icon: IconClipboardList }] : []),
  ...(role.value === 'caregiver' ? [
    { route: '/opportunities', name: 'Solicitudes disponibles', icon: IconSearch },
    { route: '/applications', name: 'Mis postulaciones', icon: IconClipboardCheck },
  ] : []),
  { route: '/profile', name: 'Mi perfil', icon: IconUser },
])

const roleLabel = computed(() => (role.value === 'caregiver' ? 'Profesional de salud' : 'Paciente'))

const userMenu = computed<DropdownMenuItem[]>(() => [
  {
    label: 'Cerrar sesión',
    icon: IconLogout,
    onClick: async () => {
      await signOut()
      await router.push({ name: 'login' })
    },
  },
])

watch(
  () => route.path,
  () => {
    mobileOpen.value = false
  },
)
</script>

<template>
  <div class="min-h-screen bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100">
    <div class="flex h-screen">
      <div class="hidden lg:block">
        <Sidebar
          :is-collapsed="isCollapsed"
          :logo="logo"
          title="MediConnector"
          subtitle="Cuidado a domicilio"
          :version="appVersion"
          :menu-items="menu"
          @toggle-collapse="toggleCollapse"
        />
      </div>

      <div v-if="mobileOpen" class="fixed inset-0 z-40 bg-black/30 lg:hidden" @click="mobileOpen = false" />
      <div
        class="fixed top-0 left-0 z-50 h-full w-64 transition-transform duration-300 lg:hidden"
        :class="mobileOpen ? 'translate-x-0' : '-translate-x-full'"
      >
        <Sidebar
          :is-collapsed="false"
          :logo="logo"
          title="MediConnector"
          subtitle="Cuidado a domicilio"
          :version="appVersion"
          :menu-items="menu"
          @toggle-collapse="toggleCollapse"
          @close="mobileOpen = false"
        />
      </div>

      <div class="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Navbar @toggle-mobile-sidebar="mobileOpen = !mobileOpen">
          <template #right>
            <UserProfileDropdown
              :user-name="fullName"
              :user-initials="initials"
              :user-role="roleLabel"
              :menu-items="userMenu"
              :show-notifications="false"
            />
          </template>
        </Navbar>
        <main class="flex-1 overflow-y-auto p-4 sm:p-6">
          <RouterView />
        </main>
      </div>
    </div>
    <SnackBar />
  </div>
</template>

import { createRouter, createWebHistory } from 'vue-router'
import { useAuth } from '../core/composables/useAuth'
import LayoutGuest from '../layouts/LayoutGuest.vue'
import LayoutPanel from '../layouts/LayoutPanel.vue'

const router = createRouter({
  history: createWebHistory('/app/'),
  routes: [
    {
      path: '/',
      component: LayoutGuest,
      meta: { guest: true },
      children: [
        { path: 'login', name: 'login', component: () => import('../modules/auth/views/LoginView.vue') },
        { path: 'register', name: 'register', component: () => import('../modules/auth/views/RegisterView.vue') },
      ],
    },
    {
      path: '/',
      component: LayoutPanel,
      meta: { auth: true },
      children: [
        { path: '', name: 'dashboard', component: () => import('../modules/home/views/DashboardView.vue') },
        { path: 'requests', name: 'requests', component: () => import('../modules/requests/views/PatientRequestsView.vue'), meta: { role: 'patient' } },
        { path: 'requests/new', name: 'requests.new', component: () => import('../modules/requests/views/PatientRequestsView.vue'), meta: { role: 'patient' } },
        { path: 'requests/:id', name: 'requests.detail', component: () => import('../modules/requests/views/PatientRequestDetailView.vue'), meta: { role: 'patient' } },
        { path: 'requests/:id/edit', name: 'requests.edit', component: () => import('../modules/requests/views/PatientRequestsView.vue'), meta: { role: 'patient' } },
        { path: 'profile', name: 'profile', component: () => import('../modules/profile/views/ProfileView.vue') },
        { path: 'opportunities', name: 'opportunities', component: () => import('../modules/opportunities/views/OpenRequestsView.vue'), meta: { role: 'caregiver' } },
        { path: 'applications', name: 'applications', component: () => import('../modules/applications/views/MyApplicationsView.vue'), meta: { role: 'caregiver' } },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: { name: 'dashboard' } },
  ],
})

router.beforeEach((to) => {
  const { isAuthenticated, role } = useAuth()
  if (to.matched.some((r) => r.meta.auth) && !isAuthenticated.value) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  const requiredRole = to.matched.find((r) => r.meta.role)?.meta.role
  if (requiredRole && isAuthenticated.value && requiredRole !== role.value) {
    return { name: 'dashboard' }
  }
  if (to.matched.some((r) => r.meta.guest) && isAuthenticated.value) {
    return { name: 'dashboard' }
  }
})

export default router

declare module 'vue-router' {
  interface RouteMeta {
    auth?: boolean
    guest?: boolean
    role?: 'patient' | 'caregiver'
  }
}

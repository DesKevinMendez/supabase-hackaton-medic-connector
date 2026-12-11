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
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: { name: 'dashboard' } },
  ],
})

router.beforeEach((to) => {
  const { isAuthenticated } = useAuth()
  if (to.matched.some((r) => r.meta.auth) && !isAuthenticated.value) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.matched.some((r) => r.meta.guest) && isAuthenticated.value) {
    return { name: 'dashboard' }
  }
})

export default router

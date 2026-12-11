import { computed, ref } from 'vue'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../../../lib/supabase'

import type { UserRole } from '../types/database'

export type { UserRole }

const session = ref<Session | null>(null)
let initialized = false

export function useAuth() {
  const user = computed<User | null>(() => session.value?.user ?? null)
  const isAuthenticated = computed(() => !!session.value)
  const fullName = computed(() => (user.value?.user_metadata?.full_name as string) || user.value?.email || '')
  const role = computed<UserRole>(() => (user.value?.user_metadata?.role as UserRole) || 'patient')
  const initials = computed(() =>
    fullName.value
      .split(/[\s@]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join(''),
  )

  async function init() {
    if (initialized) return
    initialized = true
    const { data } = await supabase.auth.getSession()
    session.value = data.session
    supabase.auth.onAuthStateChange((_event, s) => {
      session.value = s
    })
  }

  async function signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    session.value = data.session
  }

  async function signUp(payload: { email: string; password: string; fullName: string; role: UserRole }) {
    const { data, error } = await supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: { full_name: payload.fullName, role: payload.role },
        emailRedirectTo: `${window.location.origin}/app`,
      },
    })
    if (error) throw error
    session.value = data.session
    return { needsConfirmation: !data.session }
  }

  async function signOut() {
    await supabase.auth.signOut()
    session.value = null
  }

  const isPatient = computed(() => role.value === 'patient')
  const isCaregiver = computed(() => role.value === 'caregiver')

  return { session, user, isPatient, isCaregiver, isAuthenticated, fullName, role, initials, init, signIn, signUp, signOut }
}

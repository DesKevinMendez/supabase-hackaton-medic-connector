import { supabase } from '../../../lib/supabase'
import type { Profile } from '../types/database'

export async function getMyProfile(): Promise<Profile> {
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) throw new Error('No autenticado')
  const { data, error } = await supabase.from('profiles').select('*').eq('id', auth.user.id).single()
  if (error) throw error
  return data as Profile
}

export async function getProfile(id: string): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', id).single()
  if (error) throw error
  return data as Profile
}

/** Edita el perfil propio. No se puede cambiar el rol. */
export async function updateMyProfile(
  changes: Partial<Omit<Profile, 'id' | 'role' | 'created_at' | 'updated_at'>>,
): Promise<Profile> {
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) throw new Error('No autenticado')
  const { data, error } = await supabase.from('profiles').update(changes).eq('id', auth.user.id).select().single()
  if (error) throw error
  return data as Profile
}

import { supabase } from '../../../lib/supabase'
import type { Application, ApplicationWithCaregiver, ApplicationWithRequest } from '../types/database'

/** Paciente: postulaciones recibidas en una solicitud suya, con el perfil del profesional. */
export async function listApplicationsForRequest(requestId: string): Promise<ApplicationWithCaregiver[]> {
  const { data, error } = await supabase
    .from('applications')
    .select('*, caregiver:profiles(*)')
    .eq('request_id', requestId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data as unknown as ApplicationWithCaregiver[]
}

/** Profesional: sus postulaciones con la solicitud. */
export async function listMyApplications(): Promise<ApplicationWithRequest[]> {
  const { data: auth } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('applications')
    .select('*, request:care_requests(*)')
    .eq('caregiver_id', auth.user?.id ?? '')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as unknown as ApplicationWithRequest[]
}

/** Profesional: postularse a una solicitud abierta. */
export async function applyToRequest(requestId: string, payload: { message?: string; proposed_rate?: number | null }): Promise<Application> {
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) throw new Error('No autenticado')
  const { data, error } = await supabase
    .from('applications')
    .insert({ request_id: requestId, caregiver_id: auth.user.id, ...payload })
    .select()
    .single()
  if (error) {
    if (error.code === '23505') throw new Error('Ya te postulaste a esta solicitud')
    throw error
  }
  return data as Application
}

/** Profesional: retirar una postulación pendiente. */
export async function withdrawApplication(id: string): Promise<void> {
  const { error } = await supabase.from('applications').update({ status: 'withdrawn' }).eq('id', id)
  if (error) throw error
}

/** Paciente: acepta una postulación (rechaza las demás y asigna la solicitud). */
export async function acceptApplication(id: string): Promise<void> {
  const { error } = await supabase.rpc('accept_application', { p_application_id: id })
  if (error) throw error
}

/** Paciente: rechaza una postulación. */
export async function rejectApplication(id: string): Promise<void> {
  const { error } = await supabase.from('applications').update({ status: 'rejected' }).eq('id', id)
  if (error) throw error
}

/** Realtime: avisa cuando llegan o cambian postulaciones de una solicitud. Devuelve la función para desuscribirse. */
export function onApplicationsChange(requestId: string, callback: () => void): () => void {
  const channel = supabase
    .channel(`applications:${requestId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'applications', filter: `request_id=eq.${requestId}` }, callback)
    .subscribe()
  return () => {
    supabase.removeChannel(channel)
  }
}

/** Paciente: cuántas postulaciones pendientes tiene en sus solicitudes (RLS limita a las suyas). */
export async function countPendingReceivedApplications(): Promise<number> {
  const { count, error } = await supabase
    .from('applications')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending')
  if (error) throw error
  return count ?? 0
}

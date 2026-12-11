import { supabase } from '../../../lib/supabase'
import type { CareRequest, CareRequestInput, CareRequestStatus, CareRequestWithPeople } from '../types/database'

const WITH_PEOPLE = '*, patient:profiles!care_requests_patient_id_fkey(id, full_name, phone, city), assigned_caregiver:profiles!care_requests_assigned_caregiver_id_fkey(*)'

/** Paciente: sus solicitudes, más recientes primero. */
export async function listMyRequests(): Promise<CareRequestWithPeople[]> {
  const { data: auth } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('care_requests')
    .select(WITH_PEOPLE)
    .eq('patient_id', auth.user?.id ?? '')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as unknown as CareRequestWithPeople[]
}

/** Profesional: solicitudes abiertas, con filtros opcionales. */
export async function listOpenRequests(filters: { city?: string; search?: string } = {}): Promise<CareRequestWithPeople[]> {
  let query = supabase.from('care_requests').select(WITH_PEOPLE).eq('status', 'open').order('created_at', { ascending: false })
  if (filters.city) query = query.ilike('city', `%${filters.city}%`)
  if (filters.search) query = query.or(`title.ilike.%${filters.search}%,condition.ilike.%${filters.search}%,needs.ilike.%${filters.search}%`)
  const { data, error } = await query
  if (error) throw error
  return data as unknown as CareRequestWithPeople[]
}

/** Profesional: solicitudes donde quedó asignado. */
export async function listAssignedRequests(): Promise<CareRequestWithPeople[]> {
  const { data: auth } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('care_requests')
    .select(WITH_PEOPLE)
    .eq('assigned_caregiver_id', auth.user?.id ?? '')
    .order('start_date', { ascending: true })
  if (error) throw error
  return data as unknown as CareRequestWithPeople[]
}

export async function getRequest(id: string): Promise<CareRequestWithPeople> {
  const { data, error } = await supabase.from('care_requests').select(WITH_PEOPLE).eq('id', id).single()
  if (error) throw error
  return data as unknown as CareRequestWithPeople
}

export async function createRequest(input: CareRequestInput): Promise<CareRequest> {
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) throw new Error('No autenticado')
  const { data, error } = await supabase
    .from('care_requests')
    .insert({ ...input, patient_id: auth.user.id })
    .select()
    .single()
  if (error) throw error
  return data as CareRequest
}

export async function updateRequest(id: string, changes: Partial<CareRequestInput>): Promise<CareRequest> {
  const { data, error } = await supabase.from('care_requests').update(changes).eq('id', id).select().single()
  if (error) throw error
  return data as CareRequest
}

export async function setRequestStatus(id: string, status: Extract<CareRequestStatus, 'closed' | 'cancelled'>): Promise<void> {
  const { error } = await supabase.from('care_requests').update({ status }).eq('id', id)
  if (error) throw error
}

export async function deleteRequest(id: string): Promise<void> {
  const { error } = await supabase.from('care_requests').delete().eq('id', id)
  if (error) throw error
}

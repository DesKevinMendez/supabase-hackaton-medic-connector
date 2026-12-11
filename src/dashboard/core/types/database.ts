export type UserRole = 'patient' | 'caregiver'
export type CareRequestStatus = 'open' | 'matched' | 'closed' | 'cancelled'
export type ApplicationStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn'
export type CaregiverProfession = 'doctor' | 'nurse' | 'nursing_assistant' | 'caregiver' | 'physiotherapist'

export interface Profile {
  id: string
  role: UserRole
  full_name: string
  phone: string | null
  city: string | null
  avatar_url: string | null
  profession: CaregiverProfession | null
  license_number: string | null
  years_experience: number | null
  hourly_rate: number | null
  bio: string | null
  created_at: string
  updated_at: string
}

export interface CareRequest {
  id: string
  patient_id: string
  title: string
  patient_name: string
  patient_age: number | null
  condition: string
  needs: string
  required_profession: CaregiverProfession | null
  /** 0 = domingo … 6 = sábado */
  days_of_week: number[]
  /** 'HH:MM:SS' */
  start_time: string
  end_time: string
  /** 'YYYY-MM-DD' */
  start_date: string
  end_date: string | null
  city: string
  address: string | null
  budget_per_hour: number | null
  status: CareRequestStatus
  assigned_caregiver_id: string | null
  created_at: string
  updated_at: string
}

export type CareRequestInput = Omit<
  CareRequest,
  'id' | 'patient_id' | 'status' | 'assigned_caregiver_id' | 'created_at' | 'updated_at'
>

export interface Application {
  id: string
  request_id: string
  caregiver_id: string
  message: string | null
  proposed_rate: number | null
  status: ApplicationStatus
  created_at: string
  updated_at: string
}

/** Postulación con el perfil del profesional (vista del paciente). */
export interface ApplicationWithCaregiver extends Application {
  caregiver: Profile
}

/** Postulación con su solicitud (vista del profesional). */
export interface ApplicationWithRequest extends Application {
  request: CareRequest
}

/** Solicitud con el paciente que la publicó y el profesional asignado. */
export interface CareRequestWithPeople extends CareRequest {
  patient: Pick<Profile, 'id' | 'full_name' | 'phone' | 'city'>
  assigned_caregiver: Profile | null
}

export const PROFESSION_LABELS: Record<CaregiverProfession, string> = {
  doctor: 'Médico/a',
  nurse: 'Enfermero/a',
  nursing_assistant: 'Auxiliar de enfermería',
  caregiver: 'Cuidador/a',
  physiotherapist: 'Fisioterapeuta',
}

export const REQUEST_STATUS_LABELS: Record<CareRequestStatus, string> = {
  open: 'Abierta',
  matched: 'Asignada',
  closed: 'Finalizada',
  cancelled: 'Cancelada',
}

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: 'Pendiente',
  accepted: 'Aceptada',
  rejected: 'Rechazada',
  withdrawn: 'Retirada',
}

export const DAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

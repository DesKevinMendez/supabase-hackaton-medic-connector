import { ref, type Ref } from 'vue'
import { supabase } from '../../../lib/supabase'

/**
 * Request factory para Ornito (DataTable url=…, SearchableSelect).
 * Envía el access token de Supabase como Bearer.
 */
export function useRequest() {
  const get = async <T = any>(url: string): Promise<{ data: Ref<T | null> }> => {
    const { data: session } = await supabase.auth.getSession()
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        ...(session.session ? { Authorization: `Bearer ${session.session.access_token}` } : {}),
      },
    })
    if (!response.ok) throw new Error(`Request failed (${response.status})`)
    return { data: ref(await response.json()) as Ref<T | null> }
  }
  return { get }
}

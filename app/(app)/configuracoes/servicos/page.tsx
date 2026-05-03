import { createClient } from '@/lib/supabase/server'
import type { Service } from '@/types'
import ServicosClient from './ServicosClient'

export default async function ServicosPage() {
  const supabase = createClient()

  const { data } = await supabase
    .from('services')
    .select('id, name, price_cents, duration_minutes, emoji')
    .order('created_at', { ascending: false })

  return <ServicosClient initialServices={(data as Service[]) ?? []} />
}

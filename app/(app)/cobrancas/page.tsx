import { createClient } from '@/lib/supabase/server'
import CobrancasClient from './CobrancasClient'

export default async function CobrancasPage() {
  const supabase = createClient()

  const { data: appointments } = await supabase
    .from('appointments')
    .select('id, client_name, client_phone, service, scheduled_at, amount_cents, status, payment_link')
    .order('scheduled_at', { ascending: false })

  return <CobrancasClient initialAppointments={appointments ?? []} />
}

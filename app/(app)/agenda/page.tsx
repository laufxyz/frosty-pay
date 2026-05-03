import { createClient } from '@/lib/supabase/server'
import AgendaClient from './AgendaClient'

export default async function AgendaPage() {
  const supabase = createClient()

  const [{ data: appointments }, { data: services }] = await Promise.all([
    supabase
      .from('appointments')
      .select('id, client_name, client_phone, service, scheduled_at, amount_cents, status, notes')
      .order('scheduled_at', { ascending: true }),
    supabase
      .from('services')
      .select('id, name, price_cents, duration_minutes, emoji')
      .order('name', { ascending: true }),
  ])

  return (
    <AgendaClient
      initialAppointments={appointments ?? []}
      initialServices={services ?? []}
    />
  )
}

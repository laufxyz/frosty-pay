import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import type { Service } from '@/types'
import BookingClient from './BookingClient'

export default async function BookingPage({ params }: { params: { username: string } }) {
  const supabase = createAdminClient()

  const { data: user } = await supabase
    .from('users')
    .select('id, business_name')
    .eq('username', params.username)
    .single()

  if (!user) notFound()

  const { data: services } = await supabase
    .from('services')
    .select('id, name, price_cents, duration_minutes, emoji')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .order('name')

  return (
    <div className="min-h-screen bg-[#0A0A0A]">
      <BookingClient
        username={params.username}
        businessName={user.business_name || params.username}
        services={(services ?? []) as Service[]}
      />
    </div>
  )
}

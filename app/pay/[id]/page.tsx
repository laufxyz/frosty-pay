import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import PayClient from './PayClient'

export default async function PayPage({ params }: { params: { id: string } }) {
  const supabase = createAdminClient()

  const { data: apt } = await supabase
    .from('appointments')
    .select('id, client_name, service, amount_cents, scheduled_at, pix_qr_code, pix_payload, pix_expires_at, status')
    .eq('id', params.id)
    .single()

  if (!apt || !apt.pix_qr_code || !apt.pix_payload) notFound()

  return (
    <div className="min-h-screen bg-[#0A0A0A]">
      <PayClient
        id={apt.id}
        clientName={apt.client_name}
        service={apt.service}
        amountCents={apt.amount_cents}
        scheduledAt={apt.scheduled_at}
        pixQrCode={apt.pix_qr_code}
        pixPayload={apt.pix_payload}
        pixExpiresAt={apt.pix_expires_at ?? null}
        initialStatus={apt.status}
      />
    </div>
  )
}

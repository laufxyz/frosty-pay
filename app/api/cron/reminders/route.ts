import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendReminderEmail } from '@/lib/services/emailService'
import { sendWhatsApp } from '@/lib/services/notificationService'

// Called by Vercel Cron every 15 minutes.
// Finds appointments starting in ~2 hours that haven't had a reminder sent yet.
export async function GET(request: Request) {
  if (request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  const now = Date.now()

  // Window: 1h45m → 2h15m from now (±15 min around the 2h mark)
  const windowStart = new Date(now + 105 * 60 * 1000).toISOString()
  const windowEnd   = new Date(now + 135 * 60 * 1000).toISOString()

  const { data: appointments } = await supabase
    .from('appointments')
    .select('id, client_name, client_phone, client_email, service, scheduled_at, user_id')
    .in('status', ['pending', 'confirmed'])
    .eq('reminder_sent', false)
    .gte('scheduled_at', windowStart)
    .lte('scheduled_at', windowEnd)

  let sent = 0

  for (const apt of appointments ?? []) {
    if (!apt.client_email && !apt.client_phone) continue

    const { data: prof } = await supabase
      .from('users')
      .select('business_name')
      .eq('id', apt.user_id)
      .single()

    const businessName = prof?.business_name ?? 'Frosty Pay'
    const time = new Date(apt.scheduled_at).toLocaleTimeString('pt-BR', {
      hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo',
    })

    if (apt.client_email) {
      await sendReminderEmail({
        to:          apt.client_email,
        clientName:  apt.client_name,
        service:     apt.service,
        businessName,
        scheduledAt: apt.scheduled_at,
      })
    }

    if (apt.client_phone) {
      await sendWhatsApp(
        apt.client_phone,
        `⏰ Olá, ${apt.client_name}! Lembrete: seu *${apt.service}* é às ${time} em *${businessName}*. Te esperamos!`,
      )
    }

    await supabase.from('appointments').update({ reminder_sent: true }).eq('id', apt.id)
    sent++
  }

  return NextResponse.json({ sent, checkedAt: new Date().toISOString() })
}

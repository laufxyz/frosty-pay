import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getBusinessConfig } from '@/lib/config/businessConfig'
import { createPixCharge, PaymentServiceError } from '@/lib/services/paymentService'
import { sendPaymentWhatsApp } from '@/lib/services/notificationService'

export async function POST(request: Request) {
  const supabase = createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const body = await request.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Payload inválido' }, { status: 400 })

  const { clientName, clientPhone, service, scheduledAt, amountCents, notes } = body

  if (!clientName || !clientPhone || !service || !scheduledAt || !amountCents) {
    return NextResponse.json({ error: 'Campos obrigatórios faltando' }, { status: 400 })
  }

  // ── 1. Cria o agendamento ─────────────────────────────────────────────────

  const { data: apt, error: insertError } = await supabase
    .from('appointments')
    .insert({
      user_id:      user.id,
      client_name:  clientName,
      client_phone: clientPhone,
      service,
      scheduled_at: scheduledAt,
      amount_cents: amountCents,
      status:       'pending',
      notes:        notes ?? null,
    })
    .select('id')
    .single()

  if (insertError || !apt) {
    return NextResponse.json(
      { error: insertError?.message ?? 'Erro ao criar agendamento' },
      { status: 500 }
    )
  }

  // ── 2. Gera PIX (obrigatório — sem PIX o agendamento é removido) ────────

  let charge: Awaited<ReturnType<typeof createPixCharge>>
  try {
    charge = await createPixCharge(apt.id)
  } catch (err) {
    await supabase.from('appointments').delete().eq('id', apt.id)
    if (err instanceof PaymentServiceError && err.code === 'CONFIG_MISSING') {
      return NextResponse.json(
        { error: 'Pagamentos não configurados. Configure o Asaas antes de criar agendamentos.' },
        { status: 503 }
      )
    }
    console.error('[agenda/criar] Falha ao gerar PIX:', err)
    return NextResponse.json({ error: 'Erro ao gerar cobrança PIX.' }, { status: 500 })
  }

  // ── 3. Envia WhatsApp ─────────────────────────────────────────────────────

  const { data: profile } = await supabase
    .from('users')
    .select('business_type')
    .eq('id', user.id)
    .single()

  const businessType = (profile?.business_type ?? 'outro') as Parameters<typeof getBusinessConfig>[0]
  const message = getBusinessConfig(businessType).message(charge.clientName, charge.paymentLink)

  const wa      = await sendPaymentWhatsApp(charge.clientPhone, message)
  const warning = wa.sent ? undefined : wa.warning

  return NextResponse.json({
    appointmentId: apt.id,
    pixCreated:    true,
    waSent:        wa.sent,
    warning,
  })
}

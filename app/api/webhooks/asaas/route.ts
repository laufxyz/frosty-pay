import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { creditCoinsForPayment } from '@/lib/services/coinService'
import { sendPaymentConfirmedEmail } from '@/lib/services/emailService'
import { sendWhatsApp } from '@/lib/services/notificationService'

// ─── Asaas webhook types ──────────────────────────────────────────────────────

interface AsaasWebhookPayment {
  id: string
  status: string
  value: number
  netValue: number
  billingType: string
  externalReference: string | null
  customer: string
  dueDate: string
}

interface AsaasWebhookBody {
  event: string
  payment: AsaasWebhookPayment
}

// PIX fires PAYMENT_CONFIRMED; boleto/card fire PAYMENT_RECEIVED.
// We handle both so the route stays correct if billing type changes later.
const PAID_EVENTS = new Set(['PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED'])

// ─── Route handler ────────────────────────────────────────────────────────────

export async function POST(request: Request) {
  // ── 1. Valida token ────────────────────────────────────────────────────────

  const expectedToken = process.env.ASAAS_WEBHOOK_TOKEN

  if (!expectedToken) {
    console.error('[webhooks/asaas] ASAAS_WEBHOOK_TOKEN não configurado')
    return NextResponse.json({ error: 'Webhook não configurado' }, { status: 503 })
  }

  const receivedToken = request.headers.get('asaas-access-token')

  if (receivedToken !== expectedToken) {
    console.warn('[webhooks/asaas] Token inválido — descartando requisição')
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // ── 2. Parseia body ────────────────────────────────────────────────────────

  let body: AsaasWebhookBody

  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Payload inválido' }, { status: 400 })
  }

  const { event, payment } = body

  // ── 3. Ignora eventos não relevantes (sem retry da Asaas) ─────────────────

  if (!PAID_EVENTS.has(event)) {
    return NextResponse.json({ received: true, handled: false, event })
  }

  // ── 4. Roteia pelo prefixo da referência externa ─────────────────────────

  const ref = payment?.externalReference

  if (!ref) {
    console.warn('[webhooks/asaas] Evento sem externalReference:', payment?.id)
    return NextResponse.json({ received: true, handled: false })
  }

  const supabase = createAdminClient()

  // ── 4a. Assinatura de plataforma (platform:<userId>) ──────────────────────

  if (ref.startsWith('platform:')) {
    const periodStart = new Date()
    const periodEnd   = new Date(periodStart)
    periodEnd.setMonth(periodEnd.getMonth() + 1)

    const { data: sub, error: subError } = await supabase
      .from('platform_subscriptions')
      .update({ status: 'active', period_start: periodStart, period_end: periodEnd })
      .eq('payment_id', payment.id)
      .eq('status', 'pending')
      .select('user_id')
      .single()

    if (subError) {
      console.error('[webhooks/asaas] Falha ao ativar assinatura:', subError)
      return NextResponse.json({ error: 'Erro ao ativar assinatura' }, { status: 500 })
    }

    if (sub) {
      await supabase.from('users').update({ is_active: true }).eq('id', sub.user_id)
    }

    return NextResponse.json({ received: true, handled: true, type: 'platform_subscription' })
  }

  // ── 4b. Agendamento (appointmentId) ──────────────────────────────────────

  const appointmentId = ref

  // ── 5. Confirma agendamento ──────────────────────────────────────────────
  // Asaas payment confirmed → appointment confirmed. Idempotent on retries.

  const { data: updatedRows, error } = await supabase
    .from('appointments')
    .update({ status: 'confirmed' })
    .eq('id', appointmentId)
    .eq('status', 'pending')
    .select('id')

  if (error) {
    console.error('[webhooks/asaas] Falha ao atualizar agendamento:', error)
    // Retorna 500 para Asaas retentar automaticamente
    return NextResponse.json({ error: 'Erro ao persistir status' }, { status: 500 })
  }

  const updated = (updatedRows?.length ?? 0) > 0

  if (!updated) {
    console.info('[webhooks/asaas] Nenhum agendamento atualizado para:', appointmentId)
  }

  // ── 6. Frosty Coins + email ───────────────────────────────────────────────

  if (updated) {
    const amountCents = Math.round(payment.value * 100)
    await creditCoinsForPayment(appointmentId, amountCents)

    const { data: apt } = await supabase
      .from('appointments')
      .select('client_name, client_phone, service, amount_cents, scheduled_at, user_id')
      .eq('id', appointmentId)
      .single()

    if (apt) {
      const { data: prof } = await supabase
        .from('users')
        .select('email, business_name')
        .eq('id', apt.user_id)
        .single()

      if (prof?.email) {
        await sendPaymentConfirmedEmail({
          to:          prof.email,
          clientName:  apt.client_name,
          service:     apt.service,
          amountCents: apt.amount_cents,
          scheduledAt: apt.scheduled_at,
        })
      }

      if (apt.client_phone) {
        const date = new Date(apt.scheduled_at).toLocaleString('pt-BR', {
          timeZone: 'America/Sao_Paulo', day: '2-digit', month: 'short',
          hour: '2-digit', minute: '2-digit',
        })
        await sendWhatsApp(
          apt.client_phone,
          `✅ Pagamento confirmado! Seu *${apt.service}* está agendado para ${date}. Te esperamos!`,
        )
      }
    }
  }

  // ── 7. Responde 200 ────────────────────────────────────────────────────────

  return NextResponse.json({
    received: true,
    handled: true,
    updated,
    appointmentId,
    event,
  })
}

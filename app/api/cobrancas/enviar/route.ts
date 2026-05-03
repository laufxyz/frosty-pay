import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getBusinessConfig } from '@/lib/config/businessConfig'
import { createPixCharge, PaymentServiceError } from '@/lib/services/paymentService'
import { sendPaymentWhatsApp } from '@/lib/services/notificationService'

export async function POST(request: Request) {
  try {
    const supabase = createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const body = await request.json().catch(() => null)
    const appointmentId: string | undefined = body?.appointmentId

    if (!appointmentId) {
      return NextResponse.json({ error: 'appointmentId obrigatório' }, { status: 400 })
    }

    // ── 1. Gera (ou reutiliza) cobrança PIX ──────────────────────────────────

    const charge = await createPixCharge(appointmentId)

    // ── 2. Monta mensagem personalizada pelo tipo de negócio ─────────────────

    const { data: profile } = await supabase
      .from('users')
      .select('business_type')
      .eq('id', charge.userId)
      .single()

    const businessType = (profile?.business_type ?? 'outro') as Parameters<typeof getBusinessConfig>[0]
    const message = getBusinessConfig(businessType).message(charge.clientName, charge.paymentLink)

    // ── 3. Envia WhatsApp ─────────────────────────────────────────────────────

    const wa = await sendPaymentWhatsApp(charge.clientPhone, message)

    if (!wa.sent) {
      return NextResponse.json({
        success:     true,
        partial:     true,
        warning:     wa.warning ?? 'Cobrança criada mas WhatsApp não enviado.',
        paymentLink: charge.paymentLink,
        pixPayload:  charge.pixPayload,
      })
    }

    return NextResponse.json({
      success:     true,
      paymentId:   charge.paymentId,
      paymentLink: charge.paymentLink,
      pixPayload:  charge.pixPayload,
      waPhone:     wa.waPhone,
    })
  } catch (err) {
    if (err instanceof PaymentServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    console.error('[enviar] Unexpected error:', err)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

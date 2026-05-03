import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createPlatformCharge } from '@/lib/services/subscriptionService'
import { AsaasError } from '@/lib/services/asaasService'

export async function POST(request: Request) {
  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const planName: string    = body?.planName    ?? 'Frosty Pay Mensal'
  const amountCents: number = body?.amountCents ?? 4990

  try {
    const charge = await createPlatformCharge(user.id, amountCents, planName)

    const admin = createAdminClient()
    const { error } = await admin.from('platform_subscriptions').insert({
      user_id:      user.id,
      payment_id:   charge.paymentId,
      plan_name:    planName,
      amount_cents: amountCents,
      status:       'pending',
    })

    if (error) {
      console.error('[assinatura/criar] Falha ao salvar assinatura:', error)
      return NextResponse.json({ error: 'Cobrança criada mas não foi possível salvar.' }, { status: 500 })
    }

    return NextResponse.json({
      paymentLink: charge.paymentLink,
      pixPayload:  charge.pixPayload,
      expiresAt:   charge.expiresAt,
    })
  } catch (err) {
    if (err instanceof AsaasError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    console.error('[assinatura/criar]', err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

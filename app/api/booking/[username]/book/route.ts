import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createPixCharge, PaymentServiceError } from '@/lib/services/paymentService'

export async function POST(
  request: Request,
  { params }: { params: { username: string } }
) {
  const body = await request.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'Payload inválido' }, { status: 400 })

  const { serviceId, scheduledAt, clientName, clientPhone } = body

  if (!serviceId || !scheduledAt || !clientName || !clientPhone) {
    return NextResponse.json({ error: 'Campos obrigatórios faltando' }, { status: 400 })
  }

  const supabase = createAdminClient()

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('username', params.username)
    .single()

  if (!user) return NextResponse.json({ error: 'Profissional não encontrado' }, { status: 404 })

  const { data: service } = await supabase
    .from('services')
    .select('id, name, price_cents')
    .eq('id', serviceId)
    .eq('user_id', user.id)
    .eq('is_active', true)
    .single()

  if (!service) return NextResponse.json({ error: 'Serviço não encontrado' }, { status: 404 })

  // Insert appointment
  const { data: apt, error: insertError } = await supabase
    .from('appointments')
    .insert({
      user_id:      user.id,
      client_name:  clientName,
      client_phone: clientPhone,
      service:      service.name,
      scheduled_at: scheduledAt,
      amount_cents: service.price_cents,
      status:       'pending',
    })
    .select('id')
    .single()

  if (insertError || !apt) {
    return NextResponse.json({ error: 'Erro ao criar agendamento' }, { status: 500 })
  }

  // Create PIX — if it fails, delete the appointment and surface the error
  try {
    await createPixCharge(apt.id, { adminMode: true })
  } catch (err) {
    await supabase.from('appointments').delete().eq('id', apt.id)
    const msg = err instanceof PaymentServiceError ? err.message : 'Erro ao gerar cobrança PIX.'
    return NextResponse.json({ error: msg }, { status: 500 })
  }

  return NextResponse.json({ appointmentId: apt.id })
}

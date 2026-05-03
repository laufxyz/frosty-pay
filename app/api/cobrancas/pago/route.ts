import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { creditCoinsForPayment } from '@/lib/services/coinService'

export async function POST(request: Request) {
  const supabase = createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const appointmentId: string | undefined = body?.appointmentId

  if (!appointmentId) {
    return NextResponse.json({ error: 'appointmentId obrigatório' }, { status: 400 })
  }

  // Fetch first to get amount_cents for coin crediting, and validate ownership.
  const { data: apt, error: fetchError } = await supabase
    .from('appointments')
    .select('id, amount_cents, status')
    .eq('id', appointmentId)
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .single()

  if (fetchError || !apt) {
    return NextResponse.json(
      { error: 'Agendamento não encontrado ou não está pendente' },
      { status: 404 }
    )
  }

  const { error: updateError } = await supabase
    .from('appointments')
    .update({ status: 'confirmed' })
    .eq('id', apt.id)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  await creditCoinsForPayment(apt.id, apt.amount_cents)

  return NextResponse.json({ confirmed: true, appointmentId: apt.id })
}

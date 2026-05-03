import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const appointmentId: string | undefined = body?.appointmentId

  if (!appointmentId) {
    return NextResponse.json({ error: 'appointmentId obrigatório' }, { status: 400 })
  }

  // Only the owner can confirm their own appointments (RLS also enforces this).
  // .eq('status', 'paid') ensures no appointment is confirmed without prior payment.
  const { data, error } = await supabase
    .from('appointments')
    .update({ status: 'confirmed' })
    .eq('id', appointmentId)
    .eq('user_id', user.id)
    .eq('status', 'paid')
    .select('id')
    .single()

  if (error || !data) {
    return NextResponse.json(
      { error: 'Agendamento não encontrado ou não está com status "pago"' },
      { status: 404 }
    )
  }

  return NextResponse.json({ confirmed: true, appointmentId })
}

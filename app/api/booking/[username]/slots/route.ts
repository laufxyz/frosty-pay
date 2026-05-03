import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

// Generates 30-min slots from 08:00 to 18:30 for a given date,
// excluding times already booked (pending or confirmed).
export async function GET(
  request: Request,
  { params }: { params: { username: string } }
) {
  const { searchParams } = new URL(request.url)
  const date = searchParams.get('date') // YYYY-MM-DD

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'date inválido' }, { status: 400 })
  }

  const supabase = createAdminClient()

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('username', params.username)
    .single()

  if (!user) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 })

  const { data: booked } = await supabase
    .from('appointments')
    .select('scheduled_at')
    .eq('user_id', user.id)
    .in('status', ['pending', 'confirmed'])
    .gte('scheduled_at', `${date}T00:00:00Z`)
    .lt('scheduled_at',  `${date}T23:59:59Z`)

  const bookedTimes = new Set(
    (booked ?? []).map(a => a.scheduled_at.slice(11, 16))
  )

  const slots: string[] = []
  for (let h = 8; h < 19; h++) {
    for (const m of [0, 30]) {
      if (h === 18 && m === 30) break
      const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
      if (!bookedTimes.has(time)) slots.push(time)
    }
  }

  return NextResponse.json({ slots })
}

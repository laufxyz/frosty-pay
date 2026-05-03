import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

// Colunas seguras para expor publicamente — sem dados do dono do negócio
const PUBLIC_COLUMNS = [
  'id',
  'client_name',
  'service',
  'amount_cents',
  'status',
  'payment_id',
  'payment_link',
  'pix_payload',
  'pix_qr_code',
  'pix_expires_at',
  'scheduled_at',
].join(', ')

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params

  if (!id?.match(/^[0-9a-f-]{36}$/i)) {
    return NextResponse.json({ error: 'ID inválido' }, { status: 400 })
  }

  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('appointments')
    .select(PUBLIC_COLUMNS)
    .eq('id', id)
    .not('payment_link', 'is', null)   // só expõe se cobrança foi gerada
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'Cobrança não encontrada' }, { status: 404 })
  }

  return NextResponse.json(data, {
    headers: {
      'Cache-Control': 'private, no-store',
    },
  })
}

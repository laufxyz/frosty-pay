import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  const supabase = createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const apiKey: string | undefined = body?.apiKey

  if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
    return NextResponse.json({ error: 'apiKey obrigatório' }, { status: 400 })
  }

  const admin = createAdminClient()
  const { error, count } = await admin
    .from('users')
    .update({ asaas_api_key: apiKey.trim() }, { count: 'exact' })
    .eq('id', user.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!count)  return NextResponse.json({ error: 'Perfil não encontrado' }, { status: 404 })

  return NextResponse.json({ saved: true })
}

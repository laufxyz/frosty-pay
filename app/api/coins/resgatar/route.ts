import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = createClient()

  // ── Autenticação ──────────────────────────────────────────────────────────
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  }

  // ── Payload ───────────────────────────────────────────────────────────────
  const body = await request.json().catch(() => null)
  const rewardId: string | undefined = body?.rewardId

  if (!rewardId) {
    return NextResponse.json({ error: 'rewardId obrigatório' }, { status: 400 })
  }

  // ── Resgate atômico via função Postgres ───────────────────────────────────
  // redeem_reward: valida saldo, estoque, debita coins e gera cupom atomicamente.
  const { data, error } = await supabase.rpc('redeem_reward', {
    p_user_id:   user.id,
    p_reward_id: rewardId,
  })

  if (error) {
    console.error('[api/coins/resgatar]', error)
    return NextResponse.json({ error: 'Erro interno ao processar resgate' }, { status: 500 })
  }

  // A função retorna { error: string } ou { success: true, coupon_code, ... }
  if (data?.error) {
    return NextResponse.json({ error: data.error }, { status: 422 })
  }

  return NextResponse.json({
    coupon_code:   data.coupon_code,
    redemption_id: data.redemption_id,
    coins_spent:   data.coins_spent,
  })
}

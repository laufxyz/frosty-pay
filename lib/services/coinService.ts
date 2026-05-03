import { createAdminClient } from '@/lib/supabase/admin'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CoinReward {
  id: string
  name: string
  description: string | null
  coin_cost: number
  reward_type: 'discount_percent' | 'discount_fixed' | 'free_service' | 'custom'
  reward_value: number
  stock: number | null
  sort_order: number
}

export interface CoinTransaction {
  id: string
  amount: number
  type: 'payment_credit' | 'redemption' | 'bonus' | 'adjustment'
  description: string
  created_at: string
}

export interface CoinRedemption {
  id: string
  coins_spent: number
  coupon_code: string
  status: 'active' | 'used' | 'expired' | 'cancelled'
  redeemed_at: string
  reward: Pick<CoinReward, 'name' | 'reward_type' | 'reward_value'>
}

// ─── Payment credit (chamado pelo webhook — usa service role) ─────────────────

/**
 * Credita Frosty Coins ao dono do negócio após um pagamento PIX confirmado.
 * A taxa de crédito é definida por `users.coin_rate` (padrão: 1 coin por R$1).
 */
export async function creditCoinsForPayment(
  appointmentId: string,
  amountCents: number,
): Promise<void> {
  const supabase = createAdminClient()

  // Busca appointment para obter user_id e nome do serviço
  const { data: apt, error: aptErr } = await supabase
    .from('appointments')
    .select('id, user_id, service')
    .eq('id', appointmentId)
    .single()

  if (aptErr || !apt) {
    console.error('[coinService] Appointment não encontrado:', appointmentId, aptErr)
    return
  }

  // Busca coin_rate do usuário
  const { data: user, error: userErr } = await supabase
    .from('users')
    .select('coin_rate')
    .eq('id', apt.user_id)
    .single()

  if (userErr || !user) {
    console.error('[coinService] Usuário não encontrado:', apt.user_id, userErr)
    return
  }

  const rate = Number(user.coin_rate ?? 1)
  const coins = Math.floor((amountCents / 100) * rate)

  if (coins <= 0) return

  const { error: txErr } = await supabase.from('coin_transactions').insert({
    user_id:        apt.user_id,
    appointment_id: apt.id,
    amount:         coins,
    type:           'payment_credit',
    description:    `Pagamento confirmado: ${apt.service}`,
  })

  if (txErr) {
    console.error('[coinService] Falha ao inserir transação de coins:', txErr)
  }
}

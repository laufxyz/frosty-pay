import { createClient } from '@/lib/supabase/server'
import type { Reward, Redemption } from '@/types'
import LojaClient from './LojaClient'

export default async function LojaPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  const [txRes, rewardRes, redemptionRes] = await Promise.all([
    supabase.from('coin_transactions').select('amount').eq('user_id', user.id),
    supabase.from('coin_rewards').select('*').eq('is_active', true).order('sort_order'),
    supabase
      .from('coin_redemptions')
      .select('id, coins_spent, coupon_code, status, redeemed_at, reward:reward_id(name, reward_type, reward_value)')
      .eq('user_id', user.id)
      .order('redeemed_at', { ascending: false }),
  ])

  const balance = txRes.data?.reduce((s, t) => s + t.amount, 0) ?? 0
  const rewards = (rewardRes.data as Reward[]) ?? []
  const redemptions = (redemptionRes.data as unknown as Redemption[]) ?? []

  return (
    <LojaClient
      initialBalance={balance}
      initialRewards={rewards}
      initialRedemptions={redemptions}
    />
  )
}

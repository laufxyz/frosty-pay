// ─── Appointment ──────────────────────────────────────────────────────────────

export type AppointmentStatus = 'pending' | 'paid' | 'confirmed' | 'cancelled' | 'no_show'

export interface Appointment {
  id: string
  client_name: string
  client_phone?: string
  service: string
  scheduled_at: string
  amount_cents: number
  status: AppointmentStatus
  notes?: string | null
  payment_link?: string | null
}

// ─── Service ──────────────────────────────────────────────────────────────────

export interface Service {
  id: string
  name: string
  price_cents: number
  duration_minutes: number
  emoji: string
}

// ─── Frosty Coins ─────────────────────────────────────────────────────────────

export interface Reward {
  id: string
  name: string
  description: string | null
  coin_cost: number
  reward_type: 'discount_percent' | 'discount_fixed' | 'free_service' | 'custom'
  reward_value: number
  stock: number | null
  sort_order: number
}

export interface Redemption {
  id: string
  coins_spent: number
  coupon_code: string
  status: 'active' | 'used' | 'expired' | 'cancelled'
  redeemed_at: string
  reward: { name: string; reward_type: string; reward_value: number }
}

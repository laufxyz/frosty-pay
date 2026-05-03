'use client'

import { useState, useCallback, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Reward, Redemption } from '@/types'
import { CoinIcon, GiftIcon, TicketIcon, CopyIcon, CheckIcon } from '@/components/ui/icons'

type Tab = 'rewards' | 'coupons'

// ─── Helpers (loja-specific) ──────────────────────────────────────────────────

function rewardLabel(r: Reward): string {
  if (r.reward_type === 'discount_percent') return `${r.reward_value}% off`
  if (r.reward_type === 'discount_fixed')
    return `R$ ${(r.reward_value / 100).toFixed(2).replace('.', ',')} off`
  if (r.reward_type === 'free_service') return 'Grátis'
  return 'Especial'
}

function statusCfg(status: Redemption['status']) {
  return {
    active:    { label: 'Ativo',     cls: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' },
    used:      { label: 'Utilizado', cls: 'text-gray-400 bg-white/[0.05] border-white/10' },
    expired:   { label: 'Expirado',  cls: 'text-red-400 bg-red-400/10 border-red-400/20' },
    cancelled: { label: 'Cancelado', cls: 'text-gray-500 bg-white/[0.03] border-white/[0.06]' },
  }[status]
}

// ─── Client Component ─────────────────────────────────────────────────────────

export default function LojaClient({
  initialBalance,
  initialRewards,
  initialRedemptions,
}: {
  initialBalance: number
  initialRewards: Reward[]
  initialRedemptions: Redemption[]
}) {
  const supabase = useMemo(() => createClient(), [])

  const [balance, setBalance]         = useState(initialBalance)
  const [rewards]                     = useState<Reward[]>(initialRewards)
  const [redemptions, setRedemptions] = useState<Redemption[]>(initialRedemptions)
  const [tab, setTab]                 = useState<Tab>('rewards')
  const [redeeming, setRedeeming]     = useState<string | null>(null)
  const [toast, setToast]             = useState<{ msg: string; type: 'ok' | 'err' } | null>(null)
  const [copied, setCopied]           = useState<string | null>(null)

  const refreshAfterRedeem = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const [txRes, redemptionRes] = await Promise.all([
      supabase.from('coin_transactions').select('amount').eq('user_id', user.id),
      supabase
        .from('coin_redemptions')
        .select('id, coins_spent, coupon_code, status, redeemed_at, reward:reward_id(name, reward_type, reward_value)')
        .eq('user_id', user.id)
        .order('redeemed_at', { ascending: false }),
    ])

    setBalance(txRes.data?.reduce((s, t) => s + t.amount, 0) ?? 0)
    setRedemptions((redemptionRes.data as unknown as Redemption[]) ?? [])
  }, [supabase])

  function showToast(msg: string, type: 'ok' | 'err') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  async function handleRedeem(reward: Reward) {
    if (balance < reward.coin_cost) return
    setRedeeming(reward.id)
    try {
      const res = await fetch('/api/coins/resgatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rewardId: reward.id }),
      })
      const data = await res.json()
      if (!res.ok || data.error) { showToast(data.error ?? 'Erro ao resgatar', 'err'); return }
      showToast(`Cupom gerado: ${data.coupon_code}`, 'ok')
      await refreshAfterRedeem()
      setTab('coupons')
    } finally {
      setRedeeming(null)
    }
  }

  function handleCopy(code: string) {
    navigator.clipboard.writeText(code).catch(() => {})
    setCopied(code)
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <div className="px-4 pt-6 pb-8 space-y-5">

      {/* ── Balance card ── */}
      <div className="bg-gradient-to-br from-amber-500/20 via-amber-500/10 to-transparent border border-amber-500/20 rounded-2xl p-5">
        <p className="text-xs font-medium text-amber-400/80 uppercase tracking-wider mb-2">Seu saldo</p>
        <div className="flex items-center gap-3">
          <CoinIcon size={36} />
          <div>
            <p className="text-3xl font-bold text-white leading-none">{balance.toLocaleString('pt-BR')}</p>
            <p className="text-xs text-amber-400/70 mt-0.5">Frosty Coins</p>
          </div>
        </div>
        <p className="text-[11px] text-amber-400/50 mt-3 leading-relaxed">
          Você ganha coins automaticamente a cada pagamento PIX confirmado.
        </p>
      </div>

      {/* ── Tabs ── */}
      <div className="flex bg-white/[0.04] rounded-xl p-1 gap-1">
        {([['rewards', GiftIcon, 'Recompensas'], ['coupons', TicketIcon, 'Meus Cupons']] as const).map(
          ([key, Icon, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all ${
                tab === key ? 'bg-[#3B82F6] text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              <Icon />
              {label}
            </button>
          )
        )}
      </div>

      {/* ── Rewards ── */}
      {tab === 'rewards' && (
        <div className="space-y-3">
          {rewards.length === 0 && (
            <p className="text-center text-gray-600 text-sm py-10">Nenhuma recompensa disponível.</p>
          )}
          {rewards.map((reward) => {
            const canRedeem = balance >= reward.coin_cost
            const isRedeeming = redeeming === reward.id
            return (
              <div key={reward.id} className="bg-[#111111] border border-white/[0.06] rounded-2xl p-4 flex items-start gap-4">
                <div className="flex-shrink-0 flex flex-col items-center justify-center bg-amber-500/10 border border-amber-500/20 rounded-xl w-14 h-14 gap-0.5">
                  <CoinIcon size={18} />
                  <span className="text-[11px] font-bold text-amber-400">
                    {reward.coin_cost >= 1000 ? `${(reward.coin_cost / 1000).toFixed(1)}k` : reward.coin_cost}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-white leading-tight">{reward.name}</p>
                      {reward.description && (
                        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{reward.description}</p>
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-amber-400 bg-amber-400/10 border border-amber-400/20 rounded-lg px-2 py-0.5 whitespace-nowrap flex-shrink-0">
                      {rewardLabel(reward)}
                    </span>
                  </div>
                  <button
                    onClick={() => handleRedeem(reward)}
                    disabled={!canRedeem || isRedeeming}
                    className={`mt-3 w-full rounded-xl py-2 text-xs font-semibold transition-all ${
                      canRedeem
                        ? 'bg-[#3B82F6] hover:bg-blue-500 active:bg-blue-600 text-white'
                        : 'bg-white/[0.04] text-gray-600 cursor-not-allowed'
                    }`}
                  >
                    {isRedeeming ? 'Resgatando...' : canRedeem ? 'Resgatar' : `Faltam ${(reward.coin_cost - balance).toLocaleString('pt-BR')} coins`}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Coupons ── */}
      {tab === 'coupons' && (
        <div className="space-y-3">
          {redemptions.length === 0 && (
            <div className="text-center py-12 space-y-2">
              <p className="text-gray-600 text-sm">Nenhum cupom ainda.</p>
              <button onClick={() => setTab('rewards')} className="text-[#3B82F6] text-xs font-medium hover:text-blue-400 transition-colors">
                Ver recompensas disponíveis
              </button>
            </div>
          )}
          {redemptions.map((r) => {
            const cfg = statusCfg(r.status)
            const isCopied = copied === r.coupon_code
            return (
              <div key={r.id} className="bg-[#111111] border border-white/[0.06] rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <p className="text-sm font-semibold text-white">{r.reward.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {r.coins_spent.toLocaleString('pt-BR')} coins •{' '}
                      {new Date(r.redeemed_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <span className={`text-[10px] font-semibold border rounded-lg px-2 py-0.5 flex-shrink-0 ${cfg.cls}`}>
                    {cfg.label}
                  </span>
                </div>
                <div className="flex items-center gap-2 bg-white/[0.04] border border-white/[0.06] rounded-xl px-3 py-2">
                  <code className="flex-1 text-xs font-mono text-amber-400 tracking-wider">{r.coupon_code}</code>
                  <button
                    onClick={() => handleCopy(r.coupon_code)}
                    className={`transition-colors ${isCopied ? 'text-emerald-400' : 'text-gray-500 hover:text-gray-300'}`}
                  >
                    {isCopied ? <CheckIcon size={16} /> : <CopyIcon />}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div className={`fixed bottom-28 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[440px] rounded-xl px-4 py-3 text-sm font-medium shadow-xl z-50 ${
          toast.type === 'ok'
            ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
            : 'bg-red-500/10 border border-red-500/20 text-red-400'
        }`}>
          {toast.msg}
        </div>
      )}
    </div>
  )
}

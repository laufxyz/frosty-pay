'use client'

import { useState, useMemo, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Appointment } from '@/types'
import { fmt } from '@/utils/format'
import { APPOINTMENT_STATUS } from '@/utils/constants'
import { CheckIcon, Spinner, WhatsAppIcon } from '@/components/ui/icons'

type FilterTab = 'pendentes' | 'pagos' | 'todos'

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'pendentes', label: 'Pendentes' },
  { key: 'pagos',     label: 'Pagos' },
  { key: 'todos',     label: 'Todos' },
]

// ─── Client Component ─────────────────────────────────────────────────────────

export default function CobrancasClient({
  initialAppointments,
}: {
  initialAppointments: Appointment[]
}) {
  const supabase = useMemo(() => createClient(), [])

  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments)
  const [tab, setTab]                   = useState<FilterTab>('pendentes')
  const [sendingId, setSendingId]       = useState<string | null>(null)
  const [markingId, setMarkingId]       = useState<string | null>(null)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [toast, setToast]               = useState<{ msg: string; type: 'ok' | 'err' } | null>(null)

  const refresh = useCallback(async () => {
    const { data } = await supabase
      .from('appointments')
      .select('id, client_name, client_phone, service, scheduled_at, amount_cents, status, payment_link')
      .order('scheduled_at', { ascending: false })
    setAppointments(data ?? [])
  }, [supabase])

  function showToast(msg: string, type: 'ok' | 'err' = 'ok') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const filtered = useMemo(() => {
    if (tab === 'pendentes') return appointments.filter((a) => a.status === 'pending')
    if (tab === 'pagos')     return appointments.filter((a) => a.status === 'paid')
    return appointments
  }, [appointments, tab])

  const summary = useMemo(() => ({
    pending: appointments.filter((a) => a.status === 'pending').reduce((s, a) => s + a.amount_cents, 0),
    paid:    appointments.filter((a) => a.status === 'paid').reduce((s, a) => s + a.amount_cents, 0),
  }), [appointments])

  async function markAsPaid(id: string) {
    setMarkingId(id)
    try {
      const res = await fetch('/api/cobrancas/pago', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ appointmentId: id }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Erro ao registrar pagamento')
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'confirmed' } : a)))
      showToast('Pagamento registrado ✓')
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao registrar pagamento.', 'err')
    }
    setMarkingId(null)
  }

  async function confirmAppointment(id: string) {
    setConfirmingId(id)
    try {
      const res = await fetch('/api/cobrancas/confirmar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appointmentId: id }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Erro ao confirmar')
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'confirmed' } : a)))
      showToast('Agendamento confirmado ✓')
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao confirmar.', 'err')
    }
    setConfirmingId(null)
  }

  async function sendWhatsApp(apt: Appointment) {
    setSendingId(apt.id)
    try {
      const res = await fetch('/api/cobrancas/enviar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appointmentId: apt.id }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Erro desconhecido')
      showToast('Cobrança enviada via WhatsApp ✓')
      await refresh()
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao enviar.', 'err')
    }
    setSendingId(null)
  }

  return (
    <div className="relative flex flex-col min-h-screen">
      {/* ── Top bar ── */}
      <div className="px-5 pt-14 pb-5">
        <p className="text-[11px] font-medium text-gray-500 uppercase tracking-widest mb-0.5">
          Frosty Pay
        </p>
        <h1 className="text-white font-bold text-2xl">Cobranças</h1>
      </div>

      {/* ── Summary cards ── */}
      <div className="grid grid-cols-2 gap-3 px-5 mb-5">
        <div className="bg-[#111111] border border-white/[0.06] rounded-2xl p-4">
          <p className="text-[11px] text-gray-500 mb-1.5">A receber</p>
          <p className="text-amber-400 font-bold text-lg leading-tight">{fmt.price(summary.pending)}</p>
          <p className="text-[10px] text-gray-600 mt-0.5">
            {appointments.filter((a) => a.status === 'pending').length} pendentes
          </p>
        </div>
        <div className="bg-[#111111] border border-white/[0.06] rounded-2xl p-4">
          <p className="text-[11px] text-gray-500 mb-1.5">Recebido</p>
          <p className="text-emerald-400 font-bold text-lg leading-tight">{fmt.price(summary.paid)}</p>
          <p className="text-[10px] text-gray-600 mt-0.5">
            {appointments.filter((a) => a.status === 'paid').length} pagos
          </p>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-2 px-5 mb-4">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              tab === t.key
                ? 'bg-[#3B82F6] text-white'
                : 'bg-[#111111] text-gray-400 border border-white/[0.06] hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── List ── */}
      <div className="flex-1 px-5 pb-6">
        {filtered.length === 0 ? (
          <EmptyState tab={tab} />
        ) : (
          <ul className="space-y-3">
            {filtered.map((apt) => (
              <CobrancaCard
                key={apt.id}
                appointment={apt}
                onMarkPaid={() => markAsPaid(apt.id)}
                onSendWhatsApp={() => sendWhatsApp(apt)}
                onConfirm={() => confirmAppointment(apt.id)}
                isMarking={markingId === apt.id}
                isSending={sendingId === apt.id}
                isConfirming={confirmingId === apt.id}
              />
            ))}
          </ul>
        )}
      </div>

      {/* ── Toast ── */}
      {toast && (
        <div
          className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl text-sm font-semibold shadow-2xl w-max max-w-[90vw] ${
            toast.type === 'ok' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  )
}

// ─── Cobrança Card ────────────────────────────────────────────────────────────

function CobrancaCard({
  appointment: a,
  onMarkPaid,
  onSendWhatsApp,
  onConfirm,
  isMarking,
  isSending,
  isConfirming,
}: {
  appointment: Appointment
  onMarkPaid: () => void
  onSendWhatsApp: () => void
  onConfirm: () => void
  isMarking: boolean
  isSending: boolean
  isConfirming: boolean
}) {
  const s = APPOINTMENT_STATUS[a.status]

  return (
    <li className="bg-[#111111] border border-white/[0.06] rounded-2xl overflow-hidden">
      <div className="flex items-start gap-3 px-4 pt-4 pb-3">
        <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${s.dot}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-white text-sm font-semibold truncate">{a.client_name}</p>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border flex-shrink-0 ${s.badge}`}>
              {s.label}
            </span>
          </div>
          <p className="text-gray-500 text-xs mt-0.5 truncate">{a.service}</p>
          <p className="text-gray-600 text-xs mt-0.5">{fmt.dateTimeShort(a.scheduled_at)}</p>
        </div>
      </div>

      <div className="mx-4 border-t border-white/[0.05]" />

      <div className="flex items-center justify-between px-4 py-3 gap-3">
        <span className="text-white font-bold text-base tabular-nums">{fmt.price(a.amount_cents)}</span>

        {a.status === 'pending' && (
          <div className="flex items-center gap-2">
            <button
              onClick={onSendWhatsApp}
              disabled={isSending}
              className="flex items-center gap-1.5 bg-[#25D366]/10 border border-[#25D366]/20 text-[#25D366] text-xs font-semibold px-3 py-1.5 rounded-xl disabled:opacity-40 transition-all hover:bg-[#25D366]/20 active:scale-95"
            >
              {isSending ? <Spinner size={14} color="#25D366" /> : <WhatsAppIcon />}
              {isSending ? 'Enviando...' : 'Cobrar'}
            </button>
            <button
              onClick={onMarkPaid}
              disabled={isMarking}
              className="flex items-center gap-1.5 bg-emerald-400/10 border border-emerald-400/20 text-emerald-400 text-xs font-semibold px-3 py-1.5 rounded-xl disabled:opacity-40 transition-all hover:bg-emerald-400/20 active:scale-95"
            >
              {isMarking ? <Spinner size={14} color="rgb(52 211 153)" /> : <CheckIcon />}
              {isMarking ? '...' : 'Pago'}
            </button>
          </div>
        )}

        {a.status === 'paid' && (
          <button
            onClick={onConfirm}
            disabled={isConfirming}
            className="flex items-center gap-1.5 bg-[#3B82F6]/10 border border-[#3B82F6]/20 text-[#3B82F6] text-xs font-semibold px-3 py-1.5 rounded-xl disabled:opacity-40 transition-all hover:bg-[#3B82F6]/20 active:scale-95"
          >
            {isConfirming ? <Spinner size={14} color="#3B82F6" /> : <CheckIcon />}
            {isConfirming ? '...' : 'Confirmar'}
          </button>
        )}

        {a.status === 'confirmed' && (
          <span className="text-[#3B82F6] text-xs font-medium flex items-center gap-1">
            <CheckIcon /> Confirmado
          </span>
        )}
      </div>
    </li>
  )
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState({ tab }: { tab: FilterTab }) {
  const msgs: Record<FilterTab, { icon: string; title: string; sub: string }> = {
    pendentes: { icon: '✅', title: 'Nada pendente!', sub: 'Todas as cobranças foram recebidas.' },
    pagos:     { icon: '💰', title: 'Sem pagamentos', sub: 'Nenhum pagamento confirmado ainda.' },
    todos:     { icon: '💳', title: 'Sem cobranças',  sub: 'Crie agendamentos para gerar cobranças.' },
  }
  const m = msgs[tab]
  return (
    <div className="flex flex-col items-center justify-center pt-20 text-center px-6">
      <div className="w-16 h-16 rounded-2xl bg-[#111111] border border-white/[0.06] flex items-center justify-center text-3xl mb-4">
        {m.icon}
      </div>
      <p className="text-white font-semibold mb-1.5">{m.title}</p>
      <p className="text-gray-500 text-sm leading-relaxed max-w-[220px]">{m.sub}</p>
    </div>
  )
}

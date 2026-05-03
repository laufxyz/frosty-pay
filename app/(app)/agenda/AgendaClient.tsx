'use client'

import { useState, useMemo, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Appointment, Service } from '@/types'
import { fmt } from '@/utils/format'
import { APPOINTMENT_STATUS, INPUT_CLS } from '@/utils/constants'
import { PlusIcon, CloseIcon, CheckIcon } from '@/components/ui/icons'

type FilterTab = 'todos' | 'hoje' | 'pendentes'

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'todos',     label: 'Todos' },
  { key: 'hoje',      label: 'Hoje' },
  { key: 'pendentes', label: 'Pendentes' },
]

function dateLabel(dateKey: string): string {
  const todayKey  = fmt.todayStr()
  const tomorrowKey = fmt.localDate(new Date(Date.now() + 86_400_000).toISOString())
  if (dateKey === todayKey)     return 'Hoje'
  if (dateKey === tomorrowKey)  return 'Amanhã'
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
}

function groupByDate(list: Appointment[]) {
  const map = new Map<string, Appointment[]>()
  for (const a of list) {
    const key = fmt.localDate(a.scheduled_at)
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(a)
  }
  return Array.from(map.entries()).map(([key, items]) => ({ key, label: dateLabel(key), items }))
}

// ─── Client Component ─────────────────────────────────────────────────────────

export default function AgendaClient({
  initialAppointments,
  initialServices,
}: {
  initialAppointments: Appointment[]
  initialServices: Service[]
}) {
  const supabase = useMemo(() => createClient(), [])

  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments)
  const [services]                       = useState<Service[]>(initialServices)
  const [tab, setTab]                    = useState<FilterTab>('todos')
  const [showModal, setShowModal]        = useState(false)

  const refresh = useCallback(async () => {
    const { data } = await supabase
      .from('appointments')
      .select('id, client_name, client_phone, service, scheduled_at, amount_cents, status, notes')
      .order('scheduled_at', { ascending: true })
    setAppointments(data ?? [])
  }, [supabase])

  const filtered = useMemo(() => {
    const today = fmt.todayStr()
    if (tab === 'hoje')      return appointments.filter((a) => fmt.localDate(a.scheduled_at) === today)
    if (tab === 'pendentes') return appointments.filter((a) => a.status === 'pending')
    return appointments
  }, [appointments, tab])

  const groups = useMemo(() => groupByDate(filtered), [filtered])

  return (
    <div className="relative flex flex-col min-h-screen">
      {/* ── Top bar ── */}
      <div className="flex items-center justify-between px-5 pt-14 pb-4">
        <div>
          <p className="text-[11px] font-medium text-gray-500 uppercase tracking-widest mb-0.5">
            Frosty Pay
          </p>
          <h1 className="text-white font-bold text-2xl">Agenda</h1>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-[#3B82F6] text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-[0_4px_20px_rgba(59,130,246,0.35)] active:scale-95 transition-transform"
        >
          <PlusIcon /> Agendar
        </button>
      </div>

      {/* ── Filter tabs ── */}
      <div className="flex gap-2 px-5 pb-4">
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
      <div className="flex-1 px-5 pb-10">
        {groups.length === 0 ? (
          <EmptyState tab={tab} onAdd={() => setShowModal(true)} />
        ) : (
          <div className="space-y-6">
            {groups.map((group) => (
              <section key={group.key}>
                <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 capitalize">
                  {group.label}
                </h2>
                <ul className="space-y-2.5">
                  {group.items.map((apt) => (
                    <AppointmentCard key={apt.id} appointment={apt} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      {/* ── Modal ── */}
      {showModal && (
        <NewAppointmentModal
          services={services}
          onClose={() => setShowModal(false)}
          onSaved={() => { refresh(); setShowModal(false) }}
        />
      )}
    </div>
  )
}

// ─── Appointment Card ─────────────────────────────────────────────────────────

function AppointmentCard({ appointment: a }: { appointment: Appointment }) {
  const s = APPOINTMENT_STATUS[a.status]
  return (
    <li className="flex items-center gap-3 bg-[#111111] border border-white/[0.06] rounded-2xl px-4 py-3.5 active:bg-[#181818] transition-colors">
      <div className="flex flex-col items-center w-12 flex-shrink-0">
        <span className="text-white text-sm font-bold tabular-nums">{fmt.time(a.scheduled_at)}</span>
        <span className={`w-1.5 h-1.5 rounded-full mt-1.5 ${s.dot}`} />
      </div>
      <div className="w-px h-10 bg-white/[0.06] flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-semibold leading-tight truncate">{a.client_name}</p>
        <p className="text-gray-500 text-xs mt-0.5 truncate">{a.service}</p>
      </div>
      <div className="flex flex-col items-end flex-shrink-0 gap-1.5">
        <span className="text-white text-sm font-semibold tabular-nums">{fmt.price(a.amount_cents)}</span>
        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${s.badge}`}>
          {s.label}
        </span>
      </div>
    </li>
  )
}

// ─── New Appointment Modal ────────────────────────────────────────────────────

function NewAppointmentModal({
  services,
  onClose,
  onSaved,
}: {
  services: Service[]
  onClose: () => void
  onSaved: () => void
}) {
  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [clientName, setClientName]           = useState('')
  const [clientPhone, setClientPhone]         = useState('')
  const [date, setDate]                       = useState(fmt.todayStr())
  const [time, setTime]                       = useState('09:00')
  const [notes, setNotes]                     = useState('')
  const [saving, setSaving]                   = useState(false)
  const [error, setError]                     = useState('')
  const [warning, setWarning]                 = useState('')

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedService) { setError('Selecione um serviço.'); return }
    if (!clientName.trim()) { setError('Informe o nome do cliente.'); return }
    if (!clientPhone.trim()) { setError('Informe o WhatsApp do cliente.'); return }

    setSaving(true)
    setError('')
    setWarning('')

    const scheduledAt = new Date(`${date}T${time}:00`).toISOString()

    const res = await fetch('/api/agenda/criar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientName:  clientName.trim(),
        clientPhone: clientPhone.trim(),
        service:     selectedService.name,
        scheduledAt,
        amountCents: selectedService.price_cents,
        notes:       notes.trim() || null,
      }),
    })

    const data = await res.json()

    if (!res.ok) { setError(data.error ?? 'Erro ao criar agendamento.'); setSaving(false); return }

    if (data.warning) {
      // Appointment saved but PIX/WhatsApp failed — show warning then close
      setWarning(data.warning)
      setSaving(false)
      setTimeout(onSaved, 3000)
    } else {
      onSaved()
    }
  }

  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#111111] rounded-t-3xl border-t border-white/[0.07] flex flex-col max-h-[92%]">
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mt-4 mb-1 flex-shrink-0" />
        <div className="flex items-center justify-between px-5 py-4 flex-shrink-0 border-b border-white/[0.06]">
          <h2 className="text-white font-semibold text-base">Novo Agendamento</h2>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/[0.08] flex items-center justify-center text-gray-400 hover:text-white transition-colors"
          >
            <CloseIcon />
          </button>
        </div>

        <form id="new-apt-form" onSubmit={handleSave} className="overflow-y-auto flex-1 px-5 py-5 space-y-5">
          <div>
            <p className="text-xs font-medium text-gray-400 mb-2.5">Serviço</p>
            {services.length === 0 ? (
              <div className="bg-[#1A1A1A] rounded-xl px-4 py-3 border border-white/[0.06]">
                <p className="text-gray-500 text-xs text-center">
                  Nenhum serviço cadastrado.{' '}
                  <a href="/configuracoes/servicos" className="text-[#3B82F6]">Cadastrar agora</a>
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {services.map((svc) => {
                  const isSelected = selectedService?.id === svc.id
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => { setSelectedService(svc); setError('') }}
                      className={[
                        'relative flex flex-col gap-1.5 rounded-xl px-3 py-3 border-2 text-left transition-all active:scale-[0.97]',
                        isSelected
                          ? 'border-[#3B82F6] bg-[#3B82F6]/10'
                          : 'border-white/[0.07] bg-[#1A1A1A] hover:border-white/20',
                      ].join(' ')}
                    >
                      {isSelected && (
                        <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-[#3B82F6] flex items-center justify-center">
                          <CheckIcon />
                        </span>
                      )}
                      <span className="text-xl leading-none">{svc.emoji}</span>
                      <span className={`text-xs font-semibold leading-tight ${isSelected ? 'text-[#3B82F6]' : 'text-white'}`}>
                        {svc.name}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] text-gray-400 font-medium">{fmt.price(svc.price_cents)}</span>
                        <span className="text-gray-700 text-[10px]">·</span>
                        <span className="text-[11px] text-gray-500">{fmt.duration(svc.duration_minutes)}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-xs font-medium text-gray-400">Cliente</p>
            <input
              type="text"
              value={clientName}
              onChange={(e) => { setClientName(e.target.value); setError('') }}
              placeholder="Nome do cliente"
              className={INPUT_CLS}
            />
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-sm select-none">📱</span>
              <input
                type="tel"
                value={clientPhone}
                onChange={(e) => { setClientPhone(e.target.value); setError('') }}
                placeholder="(11) 99999-9999"
                className={`${INPUT_CLS} pl-10`}
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400 mb-2.5">Data e horário</p>
            <div className="grid grid-cols-2 gap-3">
              <input type="date" value={date} min={fmt.todayStr()} onChange={(e) => setDate(e.target.value)} className={`${INPUT_CLS} [color-scheme:dark]`} />
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={`${INPUT_CLS} [color-scheme:dark]`} />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400 mb-2.5">
              Observações <span className="text-gray-600 font-normal">(opcional)</span>
            </p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: cliente prefere manhã, alérgico a produto X..."
              rows={3}
              className={`${INPUT_CLS} resize-none`}
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-xs">
              {error}
            </div>
          )}
          {warning && (
            <div className="bg-amber-400/10 border border-amber-400/20 rounded-xl px-4 py-3 text-amber-400 text-xs">
              {warning}
            </div>
          )}
        </form>

        <div className="flex-shrink-0 px-5 pt-3 pb-8 border-t border-white/[0.06]">
          {selectedService && (
            <div className="flex items-center justify-between mb-3 px-1">
              <span className="text-gray-400 text-xs">Total a cobrar</span>
              <span className="text-white font-bold text-base">{fmt.price(selectedService.price_cents)}</span>
            </div>
          )}
          <button
            type="submit"
            form="new-apt-form"
            disabled={saving}
            className="w-full bg-[#3B82F6] hover:bg-blue-500 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-base rounded-2xl py-4 transition-all shadow-[0_4px_24px_rgba(59,130,246,0.25)]"
          >
            {saving ? 'Salvando...' : 'Confirmar agendamento'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Empty / Skeleton ─────────────────────────────────────────────────────────

function EmptyState({ tab, onAdd }: { tab: FilterTab; onAdd: () => void }) {
  const messages: Record<FilterTab, { icon: string; title: string; sub: string }> = {
    todos:     { icon: '📅', title: 'Nenhum agendamento', sub: 'Clique em "+ Agendar" para criar o primeiro.' },
    hoje:      { icon: '☀️', title: 'Dia livre hoje',     sub: 'Nenhum agendamento para hoje.' },
    pendentes: { icon: '✅', title: 'Tudo em dia!',       sub: 'Sem agendamentos pendentes no momento.' },
  }
  const m = messages[tab]
  return (
    <div className="flex flex-col items-center justify-center pt-24 pb-10 text-center px-6">
      <div className="w-16 h-16 rounded-2xl bg-[#111111] border border-white/[0.06] flex items-center justify-center text-3xl mb-4">
        {m.icon}
      </div>
      <p className="text-white font-semibold mb-1.5">{m.title}</p>
      <p className="text-gray-500 text-sm leading-relaxed mb-7 max-w-[240px]">{m.sub}</p>
      {tab === 'todos' && (
        <button
          onClick={onAdd}
          className="bg-[#3B82F6] hover:bg-blue-500 text-white font-semibold text-sm rounded-xl px-6 py-2.5 transition-colors"
        >
          Criar agendamento
        </button>
      )}
    </div>
  )
}


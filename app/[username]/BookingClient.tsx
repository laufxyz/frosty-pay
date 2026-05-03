'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import type { Service } from '@/types'
import { fmt } from '@/utils/format'
import { INPUT_CLS } from '@/utils/constants'
import { Spinner } from '@/components/ui/icons'

interface Props {
  username: string
  businessName: string
  services: Service[]
}

export default function BookingClient({ username, businessName, services }: Props) {
  const router = useRouter()

  const [service, setService]     = useState<Service | null>(null)
  const [date, setDate]           = useState('')
  const [time, setTime]           = useState('')
  const [slots, setSlots]         = useState<string[]>([])
  const [loadingSlots, setLoading] = useState(false)
  const [clientName, setName]     = useState('')
  const [clientPhone, setPhone]   = useState('')
  const [booking, setBooking]     = useState(false)
  const [error, setError]         = useState<string | null>(null)

  const today = fmt.todayStr()

  useEffect(() => {
    if (!service || !date) return
    setTime('')
    setSlots([])
    setLoading(true)
    fetch(`/api/booking/${username}/slots?date=${date}&duration=${service.duration_minutes}`)
      .then(r => r.json())
      .then(d => setSlots(d.slots ?? []))
      .catch(() => setSlots([]))
      .finally(() => setLoading(false))
  }, [service, date, username])

  async function book() {
    if (!service || !date || !time || !clientName.trim() || !clientPhone.trim()) return
    setBooking(true)
    setError(null)
    try {
      const res  = await fetch(`/api/booking/${username}/book`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          serviceId:   service.id,
          scheduledAt: `${date}T${time}:00.000Z`,
          clientName:  clientName.trim(),
          clientPhone: clientPhone.trim(),
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Erro ao agendar')
      router.push(`/pay/${json.appointmentId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao agendar')
      setBooking(false)
    }
  }

  const canBook = !!service && !!date && !!time && !!clientName.trim() && !!clientPhone.trim()

  return (
    <div className="min-h-screen px-5 pt-14 pb-12">

      {/* Header */}
      <p className="text-[11px] font-medium text-gray-500 uppercase tracking-widest mb-1">
        Frosty Pay
      </p>
      <h1 className="text-white font-bold text-2xl mb-1">{businessName}</h1>
      <p className="text-gray-500 text-sm mb-8">Escolha um serviço e agende</p>

      {/* ── Services ── */}
      <section className="mb-7">
        <p className="text-[11px] text-gray-500 uppercase tracking-widest mb-3">Serviço</p>
        {services.length === 0 ? (
          <p className="text-gray-500 text-sm">Nenhum serviço disponível.</p>
        ) : (
          <div className="space-y-2">
            {services.map(s => (
              <button
                key={s.id}
                onClick={() => { setService(s); setTime(''); setDate('') }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border text-left transition-all ${
                  service?.id === s.id
                    ? 'bg-[#3B82F6]/10 border-[#3B82F6]/40'
                    : 'bg-[#111111] border-white/[0.06] hover:border-white/20'
                }`}
              >
                <span className="text-xl">{s.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-semibold text-sm">{s.name}</p>
                  <p className="text-gray-500 text-xs">{fmt.duration(s.duration_minutes)}</p>
                </div>
                <span className="text-amber-400 font-bold text-sm tabular-nums">
                  {fmt.price(s.price_cents)}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* ── Date ── */}
      {service && (
        <section className="mb-7">
          <p className="text-[11px] text-gray-500 uppercase tracking-widest mb-3">Data</p>
          <input
            type="date"
            value={date}
            min={today}
            onChange={e => { setDate(e.target.value); setTime('') }}
            className={INPUT_CLS}
          />
        </section>
      )}

      {/* ── Time slots ── */}
      {service && date && (
        <section className="mb-7">
          <p className="text-[11px] text-gray-500 uppercase tracking-widest mb-3">Horário</p>
          {loadingSlots ? (
            <div className="flex items-center gap-2 text-gray-500 text-sm">
              <Spinner size={14} color="#6b7280" /> Carregando...
            </div>
          ) : slots.length === 0 ? (
            <p className="text-gray-500 text-sm">Nenhum horário disponível neste dia.</p>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {slots.map(t => (
                <button
                  key={t}
                  onClick={() => setTime(t)}
                  className={`py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    time === t
                      ? 'bg-[#3B82F6] text-white'
                      : 'bg-[#111111] border border-white/[0.06] text-gray-300 hover:border-white/20'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── Client info ── */}
      {time && (
        <section className="mb-7">
          <p className="text-[11px] text-gray-500 uppercase tracking-widest mb-3">Seus dados</p>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Seu nome"
              value={clientName}
              onChange={e => setName(e.target.value)}
              className={INPUT_CLS}
            />
            <input
              type="tel"
              placeholder="WhatsApp (11) 99999-9999"
              value={clientPhone}
              onChange={e => setPhone(e.target.value)}
              className={INPUT_CLS}
            />
          </div>
        </section>
      )}

      {/* ── Error ── */}
      {error && (
        <p className="text-red-400 text-sm mb-4">{error}</p>
      )}

      {/* ── Book button ── */}
      {canBook && (
        <button
          onClick={book}
          disabled={booking}
          className="w-full bg-[#3B82F6] hover:bg-[#2563EB] text-white font-bold py-4 rounded-2xl text-base disabled:opacity-50 transition-all active:scale-[.98]"
        >
          {booking
            ? <span className="flex items-center justify-center gap-2"><Spinner size={16} color="white" /> Agendando...</span>
            : `Agendar — ${fmt.price(service!.price_cents)}`
          }
        </button>
      )}
    </div>
  )
}

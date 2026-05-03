'use client'

import { useEffect, useRef, useState } from 'react'
import { fmt } from '@/utils/format'

interface Props {
  id: string
  clientName: string
  service: string
  amountCents: number
  scheduledAt: string
  pixQrCode: string
  pixPayload: string
  pixExpiresAt: string | null
  initialStatus: string
}

export default function PayClient({
  id,
  clientName,
  service,
  amountCents,
  scheduledAt,
  pixQrCode,
  pixPayload,
  pixExpiresAt,
  initialStatus,
}: Props) {
  const [status, setStatus] = useState(initialStatus)
  const [copied, setCopied] = useState(false)
  const intervalRef         = useRef<ReturnType<typeof setInterval> | null>(null)

  const confirmed = status === 'confirmed' || status === 'paid'
  const expired   = pixExpiresAt ? new Date(pixExpiresAt) < new Date() : false

  useEffect(() => {
    if (confirmed) return

    intervalRef.current = setInterval(async () => {
      try {
        const res  = await fetch(`/api/pay/${id}/status`)
        const data = await res.json()
        if (data.status === 'confirmed' || data.status === 'paid') {
          setStatus(data.status)
          clearInterval(intervalRef.current!)
        }
      } catch { /* network hiccup — keep polling */ }
    }, 3000)

    return () => clearInterval(intervalRef.current!)
  }, [id, confirmed])

  async function copyPayload() {
    try {
      await navigator.clipboard.writeText(pixPayload)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch { /* clipboard unavailable */ }
  }

  // ── Confirmed ──────────────────────────────────────────────────────────────

  if (confirmed) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
        <div className="w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(52,211,153,0.15)]">
          <svg className="w-9 h-9 text-emerald-400" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
        </div>
        <h1 className="text-white font-bold text-2xl mb-2">Pagamento confirmado!</h1>
        <p className="text-gray-400 text-sm mb-8">
          Obrigado, <span className="text-white font-medium">{clientName.split(' ')[0]}</span>!
        </p>
        <div className="w-full max-w-sm bg-[#111111] border border-emerald-500/20 rounded-2xl p-5 text-left space-y-3">
          <Row label="Serviço"      value={service} />
          <Row label="Data"         value={fmt.dateTime(scheduledAt)} />
          <Row label="Valor pago"   value={fmt.price(amountCents)} highlight />
        </div>
        <p className="text-gray-700 text-xs mt-10">Powered by Frosty Pay ❄️</p>
      </div>
    )
  }

  // ── Pending ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col items-center px-5 pt-10 pb-12 min-h-screen">
      <div className="w-full max-w-sm flex flex-col gap-5">

        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-[#3B82F6] mb-3 shadow-[0_4px_20px_rgba(59,130,246,0.35)]">
            <span className="text-base">❄️</span>
          </div>
          <p className="text-gray-500 text-xs font-medium tracking-widest uppercase">Frosty Pay</p>
        </div>

        {/* Appointment details */}
        <div className="bg-[#111111] border border-white/[0.06] rounded-2xl p-5">
          <p className="text-gray-400 text-xs mb-0.5">{service}</p>
          <p className="text-white font-bold text-3xl tabular-nums mb-3">{fmt.price(amountCents)}</p>
          <div className="space-y-1.5 text-xs text-gray-500">
            <p><span className="text-gray-400">Cliente:</span> {clientName}</p>
            <p><span className="text-gray-400">Data:</span> {fmt.dateTime(scheduledAt)}</p>
          </div>
          <div className="mt-4 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            <span className="text-amber-400 text-xs font-medium">Aguardando pagamento</span>
          </div>
        </div>

        {/* QR Code */}
        {expired ? (
          <div className="bg-[#111111] border border-red-400/20 rounded-2xl p-5 text-center">
            <p className="text-red-400 font-semibold text-sm mb-1">QR Code expirado</p>
            <p className="text-gray-500 text-xs">Entre em contato com o estabelecimento para gerar uma nova cobrança.</p>
          </div>
        ) : (
          <div className="bg-[#111111] border border-white/[0.06] rounded-2xl p-5 flex flex-col items-center gap-4">
            <p className="text-white font-semibold text-sm self-start">Pague com PIX</p>

            {/* QR Code image */}
            <div className="bg-white rounded-2xl p-3 shadow-[0_0_30px_rgba(255,255,255,0.05)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`data:image/png;base64,${pixQrCode}`}
                alt="QR Code PIX"
                width={224}
                height={224}
                className="block"
              />
            </div>

            {pixExpiresAt && (
              <p className="text-gray-500 text-xs">
                Válido até {new Date(pixExpiresAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </p>
            )}

            {/* Steps */}
            <ol className="w-full space-y-2">
              {['Abra o app do seu banco', 'Escolha Pagar com PIX', 'Escaneie o QR Code acima', 'Confirme o pagamento'].map((step, i) => (
                <li key={i} className="flex items-center gap-2.5 text-xs text-gray-400">
                  <span className="w-5 h-5 rounded-full bg-[#3B82F6]/15 text-[#3B82F6] flex items-center justify-center flex-shrink-0 font-bold text-[10px]">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>

            {/* Copy button */}
            <div className="w-full space-y-2">
              <div className="bg-[#1A1A1A] border border-white/[0.05] rounded-xl px-3 py-2.5">
                <p className="text-gray-500 text-[10px] mb-0.5 font-medium uppercase tracking-wider">PIX Copia e Cola</p>
                <p className="text-gray-400 text-[11px] font-mono truncate">{pixPayload}</p>
              </div>
              <button
                onClick={copyPayload}
                className={`w-full flex items-center justify-center gap-2 font-semibold text-sm rounded-xl py-3 transition-all active:scale-[0.98] ${
                  copied
                    ? 'bg-emerald-500/15 border border-emerald-500/25 text-emerald-400'
                    : 'bg-[#3B82F6] hover:bg-blue-500 text-white shadow-[0_4px_16px_rgba(59,130,246,0.25)]'
                }`}
              >
                {copied ? (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                    Copiado!
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
                    </svg>
                    Copiar código PIX
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        <p className="text-center text-gray-700 text-xs">Powered by Frosty Pay ❄️</p>
      </div>
    </div>
  )
}

// ── Helper ─────────────────────────────────────────────────────────────────────

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-gray-500 text-xs">{label}</span>
      <span className={`text-sm font-medium ${highlight ? 'text-emerald-400' : 'text-white'}`}>{value}</span>
    </div>
  )
}

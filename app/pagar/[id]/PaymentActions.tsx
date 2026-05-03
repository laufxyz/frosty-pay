'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CopyIcon, CheckIcon, RefreshIcon } from '@/components/ui/icons'

// Handles the two interactive elements on the public payment page:
// copy-to-clipboard and the "already paid — check status" refresh.
// Everything else is rendered server-side.

export default function PaymentActions({ pixPayload }: { pixPayload: string }) {
  const router = useRouter()
  const [copied, setCopied] = useState(false)
  const [checking, setChecking] = useState(false)

  async function copyPix() {
    try {
      await navigator.clipboard.writeText(pixPayload)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch { /* clipboard unavailable */ }
  }

  async function checkStatus() {
    setChecking(true)
    router.refresh()          // re-runs the Server Component — re-fetches from Supabase
    setTimeout(() => setChecking(false), 1500)
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Copia-e-cola */}
      <div className="bg-[#111111] border border-white/[0.06] rounded-2xl p-4 flex flex-col gap-3">
        <p className="text-gray-400 text-xs font-medium">PIX Copia e Cola</p>
        <div className="bg-[#1A1A1A] rounded-xl px-3 py-2.5 border border-white/[0.05]">
          <p className="text-gray-400 text-[11px] font-mono break-all leading-relaxed line-clamp-2">
            {pixPayload}
          </p>
        </div>
        <button
          onClick={copyPix}
          className={`w-full flex items-center justify-center gap-2 font-semibold text-sm rounded-xl py-3 transition-all active:scale-[0.98] ${
            copied
              ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-400'
              : 'bg-[#3B82F6] hover:bg-blue-500 text-white shadow-[0_4px_20px_rgba(59,130,246,0.25)]'
          }`}
        >
          {copied ? <><CheckIcon /> Copiado!</> : <><CopyIcon /> Copiar código PIX</>}
        </button>
      </div>

      {/* Check status */}
      <button
        onClick={checkStatus}
        disabled={checking}
        className="w-full flex items-center justify-center gap-2 bg-transparent border border-white/[0.08] text-gray-400 hover:text-white hover:border-white/20 font-medium text-sm rounded-xl py-3 transition-all disabled:opacity-40"
      >
        {checking
          ? <span className="w-4 h-4 border border-gray-400 border-t-transparent rounded-full animate-spin" />
          : <RefreshIcon />}
        {checking ? 'Verificando...' : 'Já paguei — verificar status'}
      </button>
    </div>
  )
}

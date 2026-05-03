'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { businessConfigs, BusinessType } from '@/lib/config/businessConfig'

interface Props {
  businessType: BusinessType
  onBack: () => void
}

const SAMPLE_NAME = 'João Silva'
const SAMPLE_LINK = 'https://pay.frostypay.com.br/xyz123'

const TONE_LABELS: Record<string, string> = {
  casual: 'Tom casual',
  formal: 'Tom formal',
  amigavel: 'Tom amigável',
  neutro: 'Tom neutro',
}

const TOTAL_STEPS = 3

export default function MessagePreviewStep({ businessType, onBack }: Props) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const config = businessConfigs[businessType]
  const previewMessage = config.message(SAMPLE_NAME, SAMPLE_LINK)
  const now = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

  async function handleAccessDashboard() {
    setSaving(true)
    setError('')

    const supabase = createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setError('Sessão expirada. Faça login novamente.')
      setSaving(false)
      return
    }

    // Persiste o tipo de negócio confirmado no onboarding
    const { error: updateError } = await supabase
      .from('users')
      .update({ business_type: businessType })
      .eq('id', user.id)

    if (updateError) {
      setError(updateError.message)
      setSaving(false)
      return
    }

    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="flex flex-col min-h-screen px-6 pt-10 pb-10">
      {/* Header */}
      <div className="mb-6 animate-fade-up">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-300 mb-6 transition-colors"
        >
          ← Voltar
        </button>

        {/* Progress — all filled */}
        <div className="flex items-center gap-1.5">
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <div key={i} className="h-1 rounded-full flex-1 bg-[#3B82F6]" />
          ))}
          <span className="text-xs text-gray-600 font-medium ml-1 whitespace-nowrap">
            {TOTAL_STEPS} / {TOTAL_STEPS}
          </span>
        </div>

        <h2 className="text-white font-bold text-2xl mt-5 leading-tight">
          Sua mensagem ficou assim
        </h2>
        <p className="text-gray-500 text-sm mt-1.5">
          É isso que seus clientes vão receber antes do atendimento.
        </p>
      </div>

      {/* Badges */}
      <div
        className="flex items-center gap-2 mb-4 animate-fade-up"
        style={{ animationDelay: '60ms' }}
      >
        <span className="text-xs font-semibold text-[#3B82F6] bg-[#3B82F6]/10 border border-[#3B82F6]/20 px-3 py-1 rounded-full">
          {config.label}
        </span>
        <span className="text-xs font-medium text-gray-400 bg-white/[0.05] px-3 py-1 rounded-full">
          {TONE_LABELS[config.tone] ?? config.tone}
        </span>
      </div>

      {/* WhatsApp preview */}
      <div
        className="rounded-2xl overflow-hidden border border-white/[0.06] animate-fade-up"
        style={{ animationDelay: '100ms' }}
      >
        {/* Chat header */}
        <div className="bg-[#1A1A1A] px-4 py-3 flex items-center gap-3 border-b border-white/[0.05]">
          <div className="w-8 h-8 rounded-full bg-emerald-700 flex items-center justify-center flex-shrink-0">
            <span className="text-sm">🏢</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-semibold leading-tight truncate">Seu Negócio</p>
            <p className="text-gray-500 text-[11px]">via WhatsApp</p>
          </div>
          <div className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0" />
        </div>

        {/* Chat area */}
        <div className="bg-[#0D1117] px-4 py-5">
          <div className="flex justify-center mb-4">
            <span className="text-[11px] text-gray-600 bg-white/[0.04] px-3 py-1 rounded-full">
              Hoje
            </span>
          </div>

          {/* Message bubble */}
          <div className="flex justify-end">
            <div className="max-w-[88%] bg-[#005C4B] rounded-2xl rounded-tr-sm px-4 py-3 shadow-lg">
              <p className="text-[13px] text-white leading-relaxed whitespace-pre-wrap break-words">
                {previewMessage}
              </p>
              <div className="flex items-center justify-end gap-1 mt-2">
                <span className="text-[10px] text-emerald-300/60">{now}</span>
                {/* WhatsApp double-check (lido) */}
                <svg width="16" height="11" viewBox="0 0 16 11" fill="none">
                  <path
                    d="M1 5.5L4.5 9L10 1"
                    stroke="#53BDEB"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M6 5.5L9.5 9L15 1"
                    stroke="#53BDEB"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Info note */}
      <p
        className="text-xs text-gray-500 leading-relaxed mt-4 animate-fade-up"
        style={{ animationDelay: '160ms' }}
      >
        ℹ️ Esta mensagem é enviada automaticamente quando um cliente agenda. Você pode editar o texto no dashboard.
      </p>

      {/* CTA */}
      <div className="mt-auto pt-6 animate-fade-up" style={{ animationDelay: '200ms' }}>
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-xs mb-4 leading-relaxed">
            {error}
          </div>
        )}

        <button
          onClick={handleAccessDashboard}
          disabled={saving}
          className="w-full bg-[#3B82F6] hover:bg-blue-500 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-base rounded-2xl py-4 transition-all duration-150 shadow-[0_4px_24px_rgba(59,130,246,0.3)]"
        >
          {saving ? 'Salvando...' : 'Acessar Dashboard →'}
        </button>

        <p className="text-center text-xs text-gray-600 mt-3">
          Configuração concluída · Pode editar depois
        </p>
      </div>
    </div>
  )
}

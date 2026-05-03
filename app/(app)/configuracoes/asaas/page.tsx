'use client'

import { useState } from 'react'
import { INPUT_CLS } from '@/utils/constants'

type Status = 'idle' | 'loading' | 'success' | 'error'

export default function AsaasSettingsPage() {
  const [apiKey, setApiKey]   = useState('')
  const [status, setStatus]   = useState<Status>('idle')
  const [message, setMessage] = useState('')
  const [visible, setVisible] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!apiKey.trim()) return

    setStatus('loading')
    setMessage('')

    try {
      const res = await fetch('/api/settings/asaas', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ apiKey: apiKey.trim() }),
      })

      const data = await res.json()

      if (!res.ok) {
        setStatus('error')
        setMessage(data.error ?? 'Erro ao salvar.')
      } else {
        setStatus('success')
        setMessage('Chave salva com sucesso.')
        setApiKey('')
      }
    } catch {
      setStatus('error')
      setMessage('Erro de conexão.')
    }
  }

  return (
    <div className="px-5 pt-14 pb-10 max-w-lg">
      <p className="text-[11px] font-medium text-gray-500 uppercase tracking-widest mb-0.5">Configurações</p>
      <h1 className="text-white font-bold text-2xl mb-8">Integração Asaas</h1>

      <div className="bg-[#111111] border border-white/[0.06] rounded-2xl p-5">
        <p className="text-xs text-gray-500 mb-5 leading-relaxed">
          Insira sua chave de API do Asaas para habilitar cobranças PIX. Encontre a chave em{' '}
          <span className="text-gray-400">Minha Conta → Integrações</span> no painel Asaas.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Chave de API</label>
            <div className="relative">
              <input
                type={visible ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => { setApiKey(e.target.value); setStatus('idle') }}
                placeholder="$aact_..."
                autoComplete="off"
                spellCheck={false}
                className={`${INPUT_CLS} pr-12`}
              />
              <button
                type="button"
                onClick={() => setVisible((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 text-xs transition-colors"
              >
                {visible ? 'Ocultar' : 'Ver'}
              </button>
            </div>
          </div>

          {status === 'error' && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-xs">
              {message}
            </div>
          )}

          {status === 'success' && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3 text-emerald-400 text-xs">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={status === 'loading' || !apiKey.trim()}
            className="w-full bg-[#3B82F6] hover:bg-blue-500 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl py-3.5 text-sm transition-all"
          >
            {status === 'loading' ? 'Salvando...' : 'Salvar chave'}
          </button>
        </form>
      </div>
    </div>
  )
}

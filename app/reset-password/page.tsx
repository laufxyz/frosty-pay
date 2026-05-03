'use client'

import { Suspense, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

// ─── Inner form — reads session after /auth/callback exchanged the PKCE code ──

function ResetPasswordForm() {
  const router = useRouter()

  const [password, setPassword]   = useState('')
  const [confirm, setConfirm]     = useState('')
  const [error, setError]         = useState('')
  const [loading, setLoading]     = useState(false)
  const [ready, setReady]         = useState(false)
  const [done, setDone]           = useState(false)

  // /auth/callback already exchanged the code — just confirm there is a session.
  useEffect(() => {
    createClient()
      .auth.getSession()
      .then(({ data: { session } }) => {
        if (session) {
          setReady(true)
        } else {
          setError('Link de redefinição inválido ou expirado.')
        }
      })
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 8) {
      setError('A senha deve ter no mínimo 8 caracteres.')
      return
    }
    if (password !== confirm) {
      setError('As senhas não coincidem.')
      return
    }

    setLoading(true)
    setError('')

    const supabase = createClient()
    const { error: updateError } = await supabase.auth.updateUser({ password })

    if (updateError) {
      setError(updateError.message)
      setLoading(false)
      return
    }

    setDone(true)
    // Give the user a moment to read the success message, then go to dashboard.
    setTimeout(() => {
      router.push('/dashboard')
      router.refresh()
    }, 2000)
  }

  const inputCls =
    'w-full bg-[#1C1C1C] border border-white/[0.08] text-white rounded-xl px-4 py-3 text-sm placeholder-gray-600 focus:outline-none focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6]/30 transition-all'

  return (
    <div className="min-h-screen flex items-center justify-center px-5 py-10 bg-[#0A0A0A]">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#3B82F6] mb-4">
            <span className="text-white text-xl font-bold">F</span>
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">Frosty Pay</h1>
          <p className="text-gray-500 text-sm mt-1">Redefinição de senha</p>
        </div>

        <div className="bg-[#111111] rounded-2xl p-6 border border-white/[0.06]">
          {/* ── Done state ── */}
          {done && (
            <div className="text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                  <path d="M4 11l5 5L18 6" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <p className="text-white font-semibold">Senha atualizada!</p>
              <p className="text-gray-500 text-sm">Redirecionando para o dashboard…</p>
            </div>
          )}

          {/* ── Error state (invalid link) ── */}
          {!done && !ready && error && (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M10 6v5M10 14h.01" stroke="#F87171" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="10" cy="10" r="9" stroke="#F87171" strokeWidth="1.5" />
                </svg>
              </div>
              <p className="text-white font-semibold">Link inválido</p>
              <p className="text-gray-500 text-sm leading-relaxed">{error}</p>
              <Link
                href="/login"
                className="inline-block w-full text-center bg-[#3B82F6] hover:bg-blue-500 text-white font-semibold rounded-xl py-3 text-sm transition-colors"
              >
                Voltar ao login
              </Link>
            </div>
          )}

          {/* ── Loading state (checking session) ── */}
          {!done && !ready && !error && (
            <div className="flex items-center justify-center py-6">
              <div className="w-6 h-6 rounded-full border-2 border-[#3B82F6] border-t-transparent animate-spin" />
            </div>
          )}

          {/* ── Form ── */}
          {!done && ready && (
            <>
              <h2 className="text-white font-semibold text-base mb-5">Nova senha</h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">
                    Nova senha
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError('') }}
                    placeholder="Mínimo 8 caracteres"
                    minLength={8}
                    required
                    autoFocus
                    autoComplete="new-password"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">
                    Confirmar nova senha
                  </label>
                  <input
                    type="password"
                    value={confirm}
                    onChange={(e) => { setConfirm(e.target.value); setError('') }}
                    placeholder="Repita a senha"
                    minLength={8}
                    required
                    autoComplete="new-password"
                    className={inputCls}
                  />
                </div>

                {error && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-xs leading-relaxed">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#3B82F6] hover:bg-blue-500 active:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl py-3 text-sm transition-colors mt-1"
                >
                  {loading ? 'Salvando…' : 'Salvar nova senha'}
                </button>
              </form>
            </>
          )}
        </div>

        {!done && (
          <p className="text-center text-sm text-gray-600 mt-5">
            <Link href="/login" className="text-[#3B82F6] hover:text-blue-400 font-medium transition-colors">
              ← Voltar ao login
            </Link>
          </p>
        )}
      </div>
    </div>
  )
}

// ─── Suspense wrapper required because the component may eventually use ────────
// useSearchParams indirectly via hooks — safe default for all auth pages.

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  )
}

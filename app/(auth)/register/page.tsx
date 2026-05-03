'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { BusinessType } from '@/lib/config/businessConfig'

type Step = 'account' | 'business'

interface FormData {
  full_name: string
  email: string
  password: string
  business_name: string
  business_type: BusinessType
  phone: string
}

const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: 'barbearia', label: 'Barbearia' },
  { value: 'clinica_estetica', label: 'Clínica de Estética' },
  { value: 'consultorio_medico', label: 'Consultório Médico' },
  { value: 'escritorio', label: 'Escritório' },
  { value: 'outro', label: 'Outro' },
]

export default function RegisterPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('account')
  const [form, setForm] = useState<FormData>({
    full_name: '',
    email: '',
    password: '',
    business_name: '',
    business_type: 'outro',
    phone: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    setError('')
  }

  function handleNextStep(e: React.FormEvent) {
    e.preventDefault()
    if (!form.full_name.trim() || !form.email.trim() || form.password.length < 8) {
      setError('Preencha todos os campos. A senha deve ter no mínimo 8 caracteres.')
      return
    }
    setError('')
    setStep('business')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const supabase = createClient()

    // Passa todos os campos como metadata — o trigger 006_auto_create_profile.sql
    // cria o registro em public.users automaticamente, sem depender de sessão ativa.
    const { error: signUpError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: {
          full_name:     form.full_name,
          business_name: form.business_name,
          business_type: form.business_type,
          phone:         form.phone || null,
        },
      },
    })

    if (signUpError) {
      setError(signUpError.message)
      setLoading(false)
      return
    }

    router.push('/onboarding')
    router.refresh()
  }

  const inputClass =
    'w-full bg-[#1C1C1C] border border-white/[0.08] text-white rounded-xl px-4 py-3 text-sm placeholder-gray-600 focus:outline-none focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6]/30 transition-all'

  return (
    <div className="min-h-screen flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#3B82F6] mb-4">
            <span className="text-white text-xl font-bold">F</span>
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">Frosty Pay</h1>
          <p className="text-gray-500 text-sm mt-1">Crie sua conta grátis</p>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-2 mb-6">
          <div className="flex-1 h-1 rounded-full bg-[#3B82F6]" />
          <div className={`flex-1 h-1 rounded-full transition-colors ${step === 'business' ? 'bg-[#3B82F6]' : 'bg-white/10'}`} />
        </div>

        {/* Card */}
        <div className="bg-[#111111] rounded-2xl p-6 border border-white/[0.06]">
          {step === 'account' ? (
            <>
              <h2 className="text-white font-semibold text-base mb-1">Seus dados</h2>
              <p className="text-gray-500 text-xs mb-5">Passo 1 de 2</p>

              <form onSubmit={handleNextStep} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Nome completo</label>
                  <input
                    type="text"
                    name="full_name"
                    value={form.full_name}
                    onChange={handleChange}
                    placeholder="Seu nome"
                    required
                    autoComplete="name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">E-mail</label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="seu@email.com"
                    required
                    autoComplete="email"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Senha</label>
                  <input
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Mínimo 8 caracteres"
                    minLength={8}
                    required
                    autoComplete="new-password"
                    className={inputClass}
                  />
                </div>

                {error && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-xs leading-relaxed">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-[#3B82F6] hover:bg-blue-500 active:bg-blue-600 text-white font-semibold rounded-xl py-3 text-sm transition-colors mt-1"
                >
                  Continuar
                </button>
              </form>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => { setStep('account'); setError('') }}
                className="flex items-center gap-1.5 text-gray-400 hover:text-white text-xs mb-4 transition-colors"
              >
                ← Voltar
              </button>

              <h2 className="text-white font-semibold text-base mb-1">Seu negócio</h2>
              <p className="text-gray-500 text-xs mb-5">Passo 2 de 2</p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Nome do negócio</label>
                  <input
                    type="text"
                    name="business_name"
                    value={form.business_name}
                    onChange={handleChange}
                    placeholder="Ex: Barbearia do João"
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Segmento</label>
                  <select
                    name="business_type"
                    value={form.business_type}
                    onChange={handleChange}
                    required
                    className={`${inputClass} appearance-none`}
                  >
                    {BUSINESS_TYPES.map((t) => (
                      <option key={t.value} value={t.value} className="bg-[#1C1C1C]">
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">
                    WhatsApp{' '}
                    <span className="text-gray-600 font-normal">(opcional)</span>
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="(11) 99999-9999"
                    className={inputClass}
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
                  {loading ? 'Criando conta...' : 'Criar conta'}
                </button>
              </form>
            </>
          )}
        </div>

        <p className="text-center text-sm text-gray-600 mt-5">
          Já tem conta?{' '}
          <Link href="/login" className="text-[#3B82F6] hover:text-blue-400 font-medium transition-colors">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  )
}

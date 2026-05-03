'use client'

import { useState, useMemo, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Service } from '@/types'
import { fmt } from '@/utils/format'
import { INPUT_CLS } from '@/utils/constants'
import { PlusIcon, TrashIcon } from '@/components/ui/icons'

interface FormState {
  name: string
  priceCents: number
  durationMinutes: number
  emoji: string
}

const EMOJIS = ['✂️', '💈', '💅', '💆', '🧖', '🧴', '🏥', '💊', '💼', '📋', '🎯', '💪', '🦷', '👁️', '🧠', '🧗']

const DURATIONS = [
  { value: 15,  label: '15 min' },
  { value: 20,  label: '20 min' },
  { value: 30,  label: '30 min' },
  { value: 45,  label: '45 min' },
  { value: 60,  label: '1h' },
  { value: 75,  label: '1h15' },
  { value: 90,  label: '1h30' },
  { value: 120, label: '2h' },
]

const EMPTY_FORM: FormState = { name: '', priceCents: 0, durationMinutes: 30, emoji: '✂️' }

function parseCents(raw: string): number {
  return parseInt(raw.replace(/\D/g, '') || '0', 10)
}

function displayCents(cents: number): string {
  if (cents === 0) return ''
  return (cents / 100).toFixed(2).replace('.', ',')
}

// ─── Client Component ─────────────────────────────────────────────────────────

export default function ServicosClient({ initialServices }: { initialServices: Service[] }) {
  const supabase = useMemo(() => createClient(), [])

  const [services, setServices] = useState<Service[]>(initialServices)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm]         = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving]     = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [formError, setFormError] = useState('')

  const refreshServices = useCallback(async () => {
    const { data } = await supabase
      .from('services')
      .select('id, name, price_cents, duration_minutes, emoji')
      .order('created_at', { ascending: false })
    setServices(data ?? [])
  }, [supabase])

  function openForm() {
    setForm(EMPTY_FORM)
    setFormError('')
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setFormError('')
  }

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    setFormError('')
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setFormError('Informe o nome do serviço.'); return }
    if (form.priceCents <= 0) { setFormError('Informe o preço do serviço.'); return }

    setSaving(true)
    setFormError('')

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setFormError('Sessão expirada. Faça login novamente.'); setSaving(false); return }

    const { error } = await supabase.from('services').insert({
      user_id:          user.id,
      name:             form.name.trim(),
      price_cents:      form.priceCents,
      duration_minutes: form.durationMinutes,
      emoji:            form.emoji,
    })

    if (error) { setFormError(error.message); setSaving(false); return }

    await refreshServices()
    setSaving(false)
    closeForm()
  }

  async function handleDelete(id: string) {
    setDeleting(id)
    await supabase.from('services').delete().eq('id', id)
    setServices((prev) => prev.filter((s) => s.id !== id))
    setDeleting(null)
  }

  return (
    <div className="relative flex flex-col min-h-screen">
      {/* ── Top bar ── */}
      <div className="flex items-center justify-between px-5 pt-14 pb-5">
        <div>
          <p className="text-[11px] font-medium text-gray-500 uppercase tracking-widest mb-0.5">Configurações</p>
          <h1 className="text-white font-bold text-2xl">Serviços</h1>
        </div>
        <button
          onClick={openForm}
          aria-label="Adicionar serviço"
          className="w-10 h-10 rounded-full bg-[#3B82F6] flex items-center justify-center shadow-[0_4px_20px_rgba(59,130,246,0.35)] active:scale-95 transition-transform"
        >
          <PlusIcon />
        </button>
      </div>

      {/* ── List ── */}
      <div className="flex-1 px-5 pb-10">
        {services.length === 0 ? (
          <EmptyState onAdd={openForm} />
        ) : (
          <ul className="space-y-3">
            {services.map((s) => (
              <ServiceCard
                key={s.id}
                service={s}
                isDeleting={deleting === s.id}
                onDelete={() => handleDelete(s.id)}
              />
            ))}
          </ul>
        )}
      </div>

      {/* ── Bottom sheet form ── */}
      {showForm && (
        <div className="absolute inset-0 z-50 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={closeForm} />
          <div className="relative bg-[#111111] rounded-t-3xl border-t border-white/[0.07] px-5 pt-4 pb-8 animate-fade-up">
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-5" />
            <h2 className="text-white font-semibold text-base mb-5">Novo Serviço</h2>

            <form onSubmit={handleCreate} className="space-y-4">
              {/* Emoji picker */}
              <div>
                <p className="text-xs font-medium text-gray-400 mb-2">Ícone</p>
                <div className="flex flex-wrap gap-2">
                  {EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setField('emoji', em)}
                      className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all ${
                        form.emoji === em
                          ? 'bg-[#3B82F6]/20 border-2 border-[#3B82F6]'
                          : 'bg-[#1C1C1C] border-2 border-transparent hover:border-white/20'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">Nome do serviço</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setField('name', e.target.value)}
                  placeholder="Ex: Corte masculino"
                  autoFocus
                  className={INPUT_CLS}
                />
              </div>

              {/* Price + Duration */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Preço (R$)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={displayCents(form.priceCents)}
                    onChange={(e) => setField('priceCents', parseCents(e.target.value))}
                    placeholder="0,00"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Duração</label>
                  <select
                    value={form.durationMinutes}
                    onChange={(e) => setField('durationMinutes', Number(e.target.value))}
                    className={`${INPUT_CLS} appearance-none`}
                  >
                    {DURATIONS.map((d) => (
                      <option key={d.value} value={d.value} className="bg-[#1C1C1C]">{d.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {formError && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-xs">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-[#3B82F6] hover:bg-blue-500 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl py-3.5 text-sm transition-all mt-1"
              >
                {saving ? 'Salvando...' : 'Salvar serviço'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ServiceCard({
  service,
  isDeleting,
  onDelete,
}: {
  service: Service
  isDeleting: boolean
  onDelete: () => void
}) {
  const [confirming, setConfirming] = useState(false)

  return (
    <li className="flex items-center gap-3 bg-[#111111] border border-white/[0.06] rounded-2xl px-4 py-3.5">
      <div className="w-11 h-11 rounded-xl bg-[#1A1A1A] flex items-center justify-center text-2xl flex-shrink-0">
        {service.emoji}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-medium leading-snug truncate">{service.name}</p>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="text-[#3B82F6] text-xs font-semibold">{fmt.price(service.price_cents)}</span>
          <span className="text-gray-700 text-xs">·</span>
          <span className="text-gray-400 text-xs">{fmt.duration(service.duration_minutes)}</span>
        </div>
      </div>
      {confirming ? (
        <div className="flex items-center gap-3 flex-shrink-0">
          <button onClick={() => setConfirming(false)} className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
            Cancelar
          </button>
          <button
            onClick={onDelete}
            disabled={isDeleting}
            className="text-xs font-semibold text-red-400 hover:text-red-300 disabled:opacity-40 transition-colors"
          >
            {isDeleting ? '...' : 'Excluir'}
          </button>
        </div>
      ) : (
        <button
          onClick={() => setConfirming(true)}
          aria-label="Excluir"
          className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-600 hover:text-red-400 hover:bg-red-400/10 transition-all flex-shrink-0"
        >
          <TrashIcon />
        </button>
      )}
    </li>
  )
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center pt-24 pb-10 text-center px-6">
      <div className="w-16 h-16 rounded-2xl bg-[#111111] border border-white/[0.06] flex items-center justify-center text-3xl mb-4">
        ✂️
      </div>
      <p className="text-white font-semibold mb-1.5">Nenhum serviço cadastrado</p>
      <p className="text-gray-500 text-sm leading-relaxed mb-7 max-w-[240px]">
        Cadastre seus serviços para incluir em agendamentos e cobranças.
      </p>
      <button
        onClick={onAdd}
        className="bg-[#3B82F6] hover:bg-blue-500 text-white font-semibold text-sm rounded-xl px-6 py-2.5 transition-colors"
      >
        Adicionar primeiro serviço
      </button>
    </div>
  )
}

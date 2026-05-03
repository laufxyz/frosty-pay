import { createAdminClient } from '@/lib/supabase/admin'
import { fmt } from '@/utils/format'
import PaymentActions from './PaymentActions'

// ─── Type ─────────────────────────────────────────────────────────────────────

interface PaymentData {
  id: string
  client_name: string
  service: string
  amount_cents: number
  status: 'pending' | 'paid' | 'confirmed' | 'cancelled' | 'no_show'
  payment_link: string
  pix_payload: string | null
  pix_qr_code: string | null
  pix_expires_at: string | null
  scheduled_at: string
}

// ─── Page (Server Component) ──────────────────────────────────────────────────

export default async function PagarPage({ params }: { params: { id: string } }) {
  const { id } = params

  if (!id?.match(/^[0-9a-f-]{36}$/i)) return <NotFound />

  const supabase = createAdminClient()
  const { data } = await supabase
    .from('appointments')
    .select('id, client_name, service, amount_cents, status, payment_link, pix_payload, pix_qr_code, pix_expires_at, scheduled_at')
    .eq('id', id)
    .not('payment_link', 'is', null)
    .single()

  if (!data) return <NotFound />

  const p = data as PaymentData

  if (p.status === 'paid' || p.status === 'confirmed')   return <PaidView p={p} />
  if (p.status === 'cancelled' || p.status === 'no_show') return <CancelledView />

  const expired = p.pix_expires_at ? new Date(p.pix_expires_at) < new Date() : false

  return <PendingView p={p} expired={expired} />
}

// ─── Views ────────────────────────────────────────────────────────────────────

function NotFound() {
  return (
    <Shell>
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-[#111111] border border-white/[0.06] flex items-center justify-center text-3xl mx-auto mb-4">🔍</div>
        <p className="text-white font-semibold mb-2">Cobrança não encontrada</p>
        <p className="text-gray-500 text-sm">Este link é inválido ou a cobrança ainda não foi gerada.</p>
      </div>
    </Shell>
  )
}

function CancelledView() {
  return (
    <Shell>
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-[#111111] border border-white/[0.06] flex items-center justify-center text-3xl mx-auto mb-4">❌</div>
        <p className="text-white font-semibold mb-2">Cobrança cancelada</p>
        <p className="text-gray-500 text-sm">Este link não está mais disponível.</p>
      </div>
    </Shell>
  )
}

function PaidView({ p }: { p: PaymentData }) {
  return (
    <Shell>
      <div className="text-center w-full max-w-sm">
        <div className="w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 flex items-center justify-center text-4xl mx-auto mb-6 shadow-[0_0_40px_rgba(52,211,153,0.15)]">
          ✓
        </div>
        <h1 className="text-white font-bold text-2xl mb-2">Pagamento confirmado!</h1>
        <p className="text-gray-400 text-sm mb-1">
          Obrigado, <span className="text-white font-medium">{p.client_name.split(' ')[0]}</span>!
        </p>
        <p className="text-gray-500 text-sm">
          Seu agendamento de <span className="text-gray-300">{p.service}</span> está garantido.
        </p>
        <div className="mt-8 bg-[#111111] border border-emerald-500/20 rounded-2xl p-4">
          <p className="text-emerald-400 font-bold text-2xl">{fmt.price(p.amount_cents)}</p>
          <p className="text-gray-500 text-xs mt-1">{fmt.dateTime(p.scheduled_at)}</p>
        </div>
        <p className="text-gray-600 text-xs mt-8">Powered by Frosty Pay ❄️</p>
      </div>
    </Shell>
  )
}

function PendingView({ p, expired }: { p: PaymentData; expired: boolean }) {
  const expiryLabel = p.pix_expires_at
    ? (() => {
        const exp = new Date(p.pix_expires_at)
        if (exp < new Date()) return 'Expirado'
        return `Válido até ${exp.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} de ${exp.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}`
      })()
    : null

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center px-5 py-10">
      <div className="w-full max-w-sm flex flex-col gap-5">

        {/* Logo */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[#3B82F6] mb-3 shadow-[0_4px_20px_rgba(59,130,246,0.35)]">
            <span className="text-lg">❄️</span>
          </div>
          <p className="text-gray-500 text-xs font-medium">Frosty Pay</p>
        </div>

        {/* Service + amount */}
        <div className="bg-[#111111] border border-white/[0.06] rounded-2xl p-5 text-center">
          <p className="text-gray-400 text-sm mb-1">{p.service}</p>
          <p className="text-white font-bold text-4xl tabular-nums">{fmt.price(p.amount_cents)}</p>
          <p className="text-gray-600 text-xs mt-2">Agendamento: {fmt.dateTime(p.scheduled_at)}</p>
          <div className="mt-3 inline-flex items-center gap-1.5 bg-amber-400/10 border border-amber-400/20 rounded-full px-3 py-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span className="text-amber-400 text-xs font-semibold">Aguardando pagamento</span>
          </div>
        </div>

        {/* QR Code */}
        {p.pix_qr_code && !expired ? (
          <div className="bg-[#111111] border border-white/[0.06] rounded-2xl p-5 flex flex-col items-center gap-4">
            <p className="text-white font-semibold text-sm">Pague com PIX</p>
            <div className="bg-white rounded-2xl p-3 w-48 h-48 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`data:image/png;base64,${p.pix_qr_code}`} alt="QR Code PIX" className="w-full h-full object-contain" />
            </div>
            {expiryLabel && <p className="text-gray-500 text-xs">{expiryLabel}</p>}
            <ol className="text-left space-y-1.5 w-full">
              {['Abra o app do seu banco', 'Escolha "Pagar com PIX"', 'Escaneie o QR Code acima', 'Confirme o pagamento'].map((step, i) => (
                <li key={i} className="flex items-start gap-2.5 text-xs text-gray-400">
                  <span className="w-4 h-4 rounded-full bg-[#3B82F6]/20 text-[#3B82F6] flex items-center justify-center flex-shrink-0 font-bold text-[10px]">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        ) : expired ? (
          <div className="bg-[#111111] border border-red-400/20 rounded-2xl p-5 text-center">
            <p className="text-red-400 font-semibold text-sm mb-1">QR Code expirado</p>
            <p className="text-gray-500 text-xs">Entre em contato com o estabelecimento para gerar uma nova cobrança.</p>
          </div>
        ) : null}

        {/* Interactive actions (client island) */}
        {p.pix_payload && !expired && <PaymentActions pixPayload={p.pix_payload} />}

        {/* Fallback link */}
        {p.payment_link && (
          <a href={p.payment_link} target="_blank" rel="noopener noreferrer"
            className="text-center text-xs text-gray-600 hover:text-gray-400 transition-colors underline underline-offset-2">
            Abrir fatura completa
          </a>
        )}

        <p className="text-center text-gray-700 text-xs mt-2">Powered by Frosty Pay ❄️</p>
      </div>
    </div>
  )
}

// ─── Layout wrapper for centered states ───────────────────────────────────────

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center px-6">
      {children}
    </div>
  )
}

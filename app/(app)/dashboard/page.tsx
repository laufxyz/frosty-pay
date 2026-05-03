import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import type { Appointment } from '@/types'
import { fmt } from '@/utils/format'
import { APPOINTMENT_STATUS } from '@/utils/constants'

function greeting() {
  const h = ((new Date().getUTCHours() - 3) + 24) % 24
  if (h < 12) return 'Bom dia'
  if (h < 18) return 'Boa tarde'
  return 'Boa noite'
}

// ─── Page (Server Component) ──────────────────────────────────────────────────

export default async function DashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: profile }, { data: appointments }] = await Promise.all([
    supabase
      .from('users')
      .select('full_name, business_name, business_type')
      .eq('id', user!.id)
      .single(),
    supabase
      .from('appointments')
      .select('id, client_name, service, scheduled_at, amount_cents, status')
      .order('scheduled_at', { ascending: false })
      .limit(100),
  ])

  const apts: Appointment[] = appointments ?? []

  // BRT = UTC-3, permanent (Brazil abolished DST in 2019)
  const brtDateStr = new Date().toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 10)
  const [brtY, brtM] = brtDateStr.split('-').map(Number)
  const monthStart = new Date(`${brtY}-${String(brtM).padStart(2, '0')}-01T00:00:00-03:00`).toISOString()

  const now          = new Date().toISOString()
  const todayApts    = apts.filter((a) => a.scheduled_at.slice(0, 10) === brtDateStr)
  const pendingCents = apts.filter((a) => a.status === 'pending').reduce((s, a) => s + a.amount_cents, 0)
  const monthRevenue = apts.filter((a) => a.status === 'confirmed' && a.scheduled_at >= monthStart).reduce((s, a) => s + a.amount_cents, 0)
  const totalRevenue = apts.filter((a) => a.status === 'confirmed').reduce((s, a) => s + a.amount_cents, 0)
  const todayRevenue = todayApts.filter((a) => a.status === 'confirmed').reduce((s, a) => s + a.amount_cents, 0)
  const pendingCount = apts.filter((a) => a.status === 'pending').length

  const recentPayments = apts.filter((a) => a.status === 'confirmed').slice(0, 5)
  const upcoming       = apts
    .filter((a) => a.scheduled_at > now && ['pending', 'confirmed'].includes(a.status))
    .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))
    .slice(0, 5)
  const firstName = profile?.full_name?.split(' ')[0] ?? 'você'

  return (
    <div className="flex flex-col min-h-screen pb-10">
      {/* ── Header ── */}
      <div className="px-5 pt-14 pb-6">
        <p className="text-gray-500 text-sm">{greeting()},</p>
        <h1 className="text-white font-bold text-2xl leading-tight mt-0.5">
          {firstName} 👋
        </h1>
        {profile?.business_name && (
          <p className="text-gray-600 text-xs mt-1">{profile.business_name}</p>
        )}
      </div>

      {/* ── KPI Grid ── */}
      <div className="px-5 grid grid-cols-2 gap-3 mb-6">
        <KpiCard
          label="A receber"
          value={fmt.price(pendingCents)}
          sub={`${pendingCount} pendentes`}
          accent="amber"
          icon="⏳"
        />
        <KpiCard
          label="Mês atual"
          value={fmt.price(monthRevenue)}
          sub="recebido"
          accent="green"
          icon="💰"
        />
        <KpiCard
          label="Hoje"
          value={fmt.price(todayRevenue)}
          sub={todayApts.length > 0 ? `${todayApts.length} agendamento${todayApts.length > 1 ? 's' : ''}` : 'sem agendamentos'}
          accent="blue"
          icon="📅"
        />
        <KpiCard
          label="Total recebido"
          value={fmt.price(totalRevenue)}
          sub="histórico"
          accent="purple"
          icon="🏆"
        />
      </div>

      {/* ── Quick actions ── */}
      <div className="px-5 mb-6">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
          Ações rápidas
        </p>
        <div className="grid grid-cols-3 gap-2">
          <QuickAction href="/agenda"                 icon="📅" label="Agendar" />
          <QuickAction href="/cobrancas"              icon="💳" label="Cobranças" />
          <QuickAction href="/configuracoes/servicos" icon="✂️" label="Serviços" />
        </div>
      </div>

      {/* ── Upcoming appointments ── */}
      <div className="px-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Próximos</p>
          <Link href="/agenda" className="text-xs text-[#3B82F6] hover:text-blue-400 transition-colors">
            Ver todos →
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="text-gray-600 text-sm px-1">Nenhum agendamento futuro.</p>
        ) : (
          <ul className="space-y-2.5">
            {upcoming.map((apt: Appointment) => (
              <AptRow key={apt.id} apt={apt} showDate />
            ))}
          </ul>
        )}
      </div>

      {/* ── Recent payments ── */}
      <div className="px-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Pagamentos recentes</p>
          <Link href="/cobrancas" className="text-xs text-[#3B82F6] hover:text-blue-400 transition-colors">
            Ver todos →
          </Link>
        </div>
        {recentPayments.length === 0 ? (
          <div className="bg-[#111111] border border-white/[0.06] rounded-2xl px-5 py-8 text-center">
            <p className="text-gray-500 text-sm">Nenhum pagamento confirmado ainda.</p>
            <Link href="/agenda" className="inline-block mt-3 text-sm font-semibold text-[#3B82F6] hover:text-blue-400 transition-colors">
              Criar primeiro agendamento →
            </Link>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {recentPayments.map((apt: Appointment) => (
              <AptRow key={apt.id} apt={apt} showDate={false} />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────

const ACCENT: Record<string, { glow: string; icon: string }> = {
  amber:  { glow: 'shadow-[0_0_20px_rgba(251,191,36,0.08)]',  icon: 'bg-amber-400/10' },
  green:  { glow: 'shadow-[0_0_20px_rgba(52,211,153,0.08)]',  icon: 'bg-emerald-400/10' },
  blue:   { glow: 'shadow-[0_0_20px_rgba(59,130,246,0.08)]',  icon: 'bg-[#3B82F6]/10' },
  purple: { glow: 'shadow-[0_0_20px_rgba(167,139,250,0.08)]', icon: 'bg-violet-400/10' },
}

function KpiCard({ label, value, sub, accent, icon }: {
  label: string; value: string; sub: string; accent: string; icon: string
}) {
  const a = ACCENT[accent]
  return (
    <div className={`bg-[#111111] border border-white/[0.06] rounded-2xl p-4 ${a.glow}`}>
      <div className={`w-8 h-8 rounded-xl ${a.icon} flex items-center justify-center text-base mb-3`}>
        {icon}
      </div>
      <p className="text-white font-bold text-lg leading-tight truncate">{value}</p>
      <p className="text-gray-500 text-[11px] mt-0.5">{label}</p>
      <p className="text-gray-600 text-[10px] mt-0.5">{sub}</p>
    </div>
  )
}

// ─── Appointment Row ──────────────────────────────────────────────────────────

function AptRow({ apt, showDate }: { apt: Appointment; showDate: boolean }) {
  const s = APPOINTMENT_STATUS[apt.status]
  return (
    <li className="flex items-center gap-3 bg-[#111111] border border-white/[0.06] rounded-2xl px-4 py-3.5">
      <span className="text-white text-xs font-bold tabular-nums w-24 flex-shrink-0">
        {showDate ? fmt.dateTimeShort(apt.scheduled_at) : fmt.time(apt.scheduled_at)}
      </span>
      <div className="w-px h-8 bg-white/[0.06] flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-medium leading-snug truncate">{apt.client_name}</p>
        <p className="text-gray-500 text-xs truncate">{apt.service}</p>
      </div>
      <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
        <span className="text-white text-xs font-semibold tabular-nums">{fmt.price(apt.amount_cents)}</span>
        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${s.badge}`}>{s.label}</span>
      </div>
    </li>
  )
}

// ─── Quick Action ─────────────────────────────────────────────────────────────

function QuickAction({ href, icon, label }: { href: string; icon: string; label: string }) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center gap-2 bg-[#111111] border border-white/[0.06] rounded-2xl py-4 active:bg-[#1A1A1A] transition-colors"
    >
      <span className="text-2xl leading-none">{icon}</span>
      <span className="text-gray-300 text-[11px] font-medium">{label}</span>
    </Link>
  )
}

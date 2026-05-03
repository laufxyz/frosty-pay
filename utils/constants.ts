import type { AppointmentStatus } from '@/types'

// ─── Appointment status display config ────────────────────────────────────────

export const APPOINTMENT_STATUS: Record<
  AppointmentStatus,
  { label: string; dot: string; badge: string }
> = {
  pending:   { label: 'Pendente',   dot: 'bg-amber-400',   badge: 'text-amber-400 bg-amber-400/10 border-amber-400/20' },
  paid:      { label: 'Pago',       dot: 'bg-emerald-400', badge: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' },
  confirmed: { label: 'Confirmado', dot: 'bg-[#3B82F6]',   badge: 'text-[#3B82F6] bg-[#3B82F6]/10 border-[#3B82F6]/20' },
  cancelled: { label: 'Cancelado',  dot: 'bg-gray-500',    badge: 'text-gray-400 bg-white/[0.05] border-white/10' },
  no_show:   { label: 'No-show',    dot: 'bg-red-400',     badge: 'text-red-400 bg-red-400/10 border-red-400/20' },
}

// ─── Shared Tailwind input class ──────────────────────────────────────────────
// Used in forms across the app. Import instead of redeclaring locally.

export const INPUT_CLS =
  'w-full bg-[#1C1C1C] border border-white/[0.08] text-white rounded-xl px-4 py-3 text-sm ' +
  'placeholder-gray-600 focus:outline-none focus:border-[#3B82F6] focus:ring-1 ' +
  'focus:ring-[#3B82F6]/30 transition-all'

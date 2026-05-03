// Shared formatting utilities — single source of truth.
// All date/time helpers use the browser's local timezone (client) or
// the explicitly passed timezone (server) — never assume UTC.

export const fmt = {
  price: (cents: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100),

  time: (iso: string) =>
    new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),

  date: (iso: string) =>
    new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),

  dateTime: (iso: string) =>
    new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit',
    }),

  dateTimeShort: (iso: string) =>
    new Date(iso).toLocaleDateString('pt-BR', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
    }),

  // Local date key "YYYY-MM-DD" in the browser's timezone (client-side only).
  localDate: (iso: string) => {
    const d = new Date(iso)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  },

  // Today's date key in the browser's timezone — consistent with localDate().
  todayStr: () => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  },

  duration: (min: number) => {
    if (min < 60) return `${min} min`
    const h = Math.floor(min / 60)
    const m = min % 60
    return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`
  },
}

interface Props {
  onNext: () => void
}

const features = [
  { icon: '💳', text: 'Cobranças automáticas antes do horário' },
  { icon: '💬', text: 'Confirmações e lembretes via WhatsApp' },
  { icon: '📦', text: 'Pacotes e assinaturas recorrentes' },
]

export default function WelcomeStep({ onNext }: Props) {
  return (
    <div className="flex flex-col min-h-screen px-6 pt-16 pb-10">
      {/* Brand icon */}
      <div className="flex flex-col items-center mb-10 animate-fade-up">
        <div className="w-14 h-14 rounded-2xl bg-[#3B82F6] flex items-center justify-center shadow-[0_0_32px_rgba(59,130,246,0.35)]">
          <span className="text-2xl">❄️</span>
        </div>
        <span className="text-[11px] font-bold tracking-[0.2em] text-gray-500 uppercase mt-3">
          Frosty Pay
        </span>
      </div>

      {/* Headline */}
      <div className="mb-10 animate-fade-up" style={{ animationDelay: '60ms' }}>
        <h1 className="font-bebas leading-none text-[4.5rem] tracking-wide">
          <span className="block text-white">Receba antes.</span>
          <span className="block text-stroke-blue">Ponto final.</span>
        </h1>
        <p className="text-gray-400 text-sm leading-relaxed mt-4">
          Elimine no-shows e receba antes mesmo do atendimento — sem burocracia.
        </p>
      </div>

      {/* Feature pills */}
      <div className="space-y-2.5 animate-fade-up" style={{ animationDelay: '120ms' }}>
        {features.map((f) => (
          <div
            key={f.text}
            className="flex items-center gap-3 bg-[#111111] border border-white/[0.06] rounded-2xl px-4 py-3.5"
          >
            <span className="text-lg leading-none">{f.icon}</span>
            <span className="text-sm text-gray-300">{f.text}</span>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="mt-auto pt-10 animate-fade-up" style={{ animationDelay: '200ms' }}>
        <button
          onClick={onNext}
          className="w-full bg-[#3B82F6] hover:bg-blue-500 active:scale-[0.98] text-white font-semibold text-base rounded-2xl py-4 transition-all duration-150 shadow-[0_4px_24px_rgba(59,130,246,0.3)]"
        >
          Começar
        </button>
        <p className="text-center text-xs text-gray-600 mt-4">
          Grátis para começar · Sem cartão necessário
        </p>
      </div>
    </div>
  )
}

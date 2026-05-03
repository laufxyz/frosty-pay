import { businessConfigs, BusinessType } from '@/lib/config/businessConfig'

interface Props {
  selected: BusinessType | null
  onSelect: (type: BusinessType) => void
  onNext: () => void
  onBack: () => void
  currentStep: number
  totalSteps: number
}

const icons: Record<BusinessType, string> = {
  barbearia: '✂️',
  clinica_estetica: '✨',
  consultorio_medico: '🏥',
  escritorio: '💼',
  outro: '📋',
}

export default function BusinessTypeStep({
  selected,
  onSelect,
  onNext,
  onBack,
  currentStep,
  totalSteps,
}: Props) {
  const types = Object.keys(businessConfigs) as BusinessType[]

  return (
    <div className="flex flex-col min-h-screen px-6 pt-10 pb-10">
      {/* Back + progress */}
      <div className="mb-8 animate-fade-up">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-300 mb-6 transition-colors"
        >
          ← Voltar
        </button>

        <StepIndicator current={currentStep} total={totalSteps} />

        <h2 className="text-white font-bold text-2xl mt-5 leading-tight">
          Qual é o seu tipo de negócio?
        </h2>
        <p className="text-gray-500 text-sm mt-1.5">
          Vamos personalizar mensagens e tom de voz para você.
        </p>
      </div>

      {/* Grid */}
      <div
        className="grid grid-cols-2 gap-3 animate-fade-up"
        style={{ animationDelay: '80ms' }}
      >
        {types.map((type) => {
          const isSelected = selected === type
          return (
            <button
              key={type}
              onClick={() => onSelect(type)}
              className={[
                'relative flex flex-col items-center justify-center gap-2.5 rounded-2xl px-3 py-5',
                'border-2 transition-all duration-150 text-center active:scale-[0.97]',
                isSelected
                  ? 'border-[#3B82F6] bg-[#3B82F6]/10'
                  : 'border-white/[0.07] bg-[#111111] hover:border-white/20',
              ].join(' ')}
            >
              {/* Checkmark */}
              {isSelected && (
                <span className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-[#3B82F6] flex items-center justify-center">
                  <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                    <path
                      d="M1 3.5L3.5 6L8 1"
                      stroke="white"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              )}

              <span className="text-3xl leading-none">{icons[type]}</span>

              <span
                className={`text-sm font-semibold leading-tight ${
                  isSelected ? 'text-[#3B82F6]' : 'text-gray-300'
                }`}
              >
                {businessConfigs[type].label}
              </span>

              {isSelected && (
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#3B82F6]/80 bg-[#3B82F6]/15 px-2 py-0.5 rounded-full">
                  {businessConfigs[type].tone}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* CTA */}
      <div className="mt-auto pt-8 animate-fade-up" style={{ animationDelay: '160ms' }}>
        <button
          onClick={onNext}
          disabled={selected === null}
          className="w-full bg-[#3B82F6] hover:bg-blue-500 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-base rounded-2xl py-4 transition-all duration-150 shadow-[0_4px_24px_rgba(59,130,246,0.25)]"
        >
          Continuar →
        </button>
      </div>
    </div>
  )
}

function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`h-1 rounded-full flex-1 transition-all duration-300 ${
            i < current ? 'bg-[#3B82F6]' : 'bg-white/10'
          }`}
        />
      ))}
      <span className="text-xs text-gray-600 font-medium ml-1 whitespace-nowrap">
        {current} / {total}
      </span>
    </div>
  )
}

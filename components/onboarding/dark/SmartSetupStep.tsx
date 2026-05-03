'use client'

import { useState, useEffect, useRef } from 'react'

interface Props {
  onComplete: () => void
}

const SETUP_STEPS = [
  'Analisando seu segmento...',
  'Configurando mensagens automáticas...',
  'Personalizando tom de voz...',
  'Preparando seu dashboard...',
]

const STEP_DURATION = 600

export default function SmartSetupStep({ onComplete }: Props) {
  const [currentStep, setCurrentStep] = useState(0)
  const [progress, setProgress] = useState(25)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    const total = SETUP_STEPS.length

    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        const next = prev + 1
        setProgress(Math.min(Math.round(((next + 1) / total) * 100), 100))

        if (next >= total - 1) {
          clearInterval(interval)
          setTimeout(() => onCompleteRef.current(), 400)
        }

        return next
      })
    }, STEP_DURATION)

    return () => clearInterval(interval)
  }, [])

  return (
    <div className="flex flex-col min-h-screen items-center justify-center px-6 py-16">
      {/* Animated icon */}
      <div className="relative mb-12">
        <div className="w-20 h-20 rounded-3xl bg-[#3B82F6]/10 border border-[#3B82F6]/20 flex items-center justify-center">
          <span className="text-4xl">❄️</span>
        </div>
        <div className="absolute inset-0 rounded-3xl border-2 border-[#3B82F6]/20 animate-ping" />
      </div>

      {/* Title */}
      <h2 className="text-white font-bold text-xl mb-2 text-center">
        Configurando seu Frosty Pay
      </h2>
      <p className="text-[#3B82F6] text-sm font-medium mb-10 text-center min-h-[20px]">
        {SETUP_STEPS[currentStep]}
      </p>

      {/* Progress bar */}
      <div className="w-full max-w-xs">
        <div className="flex justify-between text-xs text-gray-600 mb-2">
          <span>Progresso</span>
          <span>{progress}%</span>
        </div>
        <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#3B82F6] rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Steps checklist */}
      <div className="mt-10 space-y-3 w-full max-w-xs">
        {SETUP_STEPS.map((label, i) => {
          const isDone = i < currentStep
          const isActive = i === currentStep

          return (
            <div
              key={label}
              className={`flex items-center gap-3 transition-opacity duration-300 ${
                isDone || isActive ? 'opacity-100' : 'opacity-25'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-300 ${
                  isDone
                    ? 'bg-[#3B82F6]'
                    : isActive
                    ? 'border-2 border-[#3B82F6]'
                    : 'border border-white/20'
                }`}
              >
                {isDone && (
                  <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                    <path
                      d="M1 3.5L3.5 6L8 1"
                      stroke="white"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
                {isActive && (
                  <span className="w-2 h-2 rounded-full bg-[#3B82F6] animate-pulse" />
                )}
              </span>

              <span className={`text-sm ${isDone || isActive ? 'text-gray-300' : 'text-gray-600'}`}>
                {label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

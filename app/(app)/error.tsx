'use client'

import { useEffect } from 'react'

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[app error]', error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-[#111111] border border-white/[0.06] flex items-center justify-center text-3xl mb-4">
        ⚠️
      </div>
      <p className="text-white font-semibold mb-1.5">Algo deu errado</p>
      <p className="text-gray-500 text-sm leading-relaxed mb-6 max-w-[260px]">
        Ocorreu um erro inesperado. Tente novamente ou contate o suporte.
      </p>
      <button
        onClick={reset}
        className="bg-[#3B82F6] hover:bg-blue-500 text-white font-semibold text-sm rounded-xl px-6 py-2.5 transition-colors"
      >
        Tentar novamente
      </button>
    </div>
  )
}

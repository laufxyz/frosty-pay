import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 text-center bg-[#0A0A0A]">
      <div className="w-16 h-16 rounded-2xl bg-[#111111] border border-white/[0.06] flex items-center justify-center text-3xl mb-4">
        🔍
      </div>
      <p className="text-white font-semibold mb-1.5">Página não encontrada</p>
      <p className="text-gray-500 text-sm leading-relaxed mb-6 max-w-[240px]">
        O endereço que você acessou não existe ou foi removido.
      </p>
      <Link
        href="/dashboard"
        className="bg-[#3B82F6] hover:bg-blue-500 text-white font-semibold text-sm rounded-xl px-6 py-2.5 transition-colors"
      >
        Voltar ao dashboard
      </Link>
    </div>
  )
}

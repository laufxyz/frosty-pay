import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Frosty Pay',
  description: 'Proteção de receita e automação de pagamentos',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.className} bg-gray-100 antialiased`}>
        <div className="min-h-screen flex justify-center">
          <div className="w-full max-w-[480px] bg-white min-h-screen shadow-xl relative overflow-hidden">
            {children}
          </div>
        </div>
      </body>
    </html>
  )
}

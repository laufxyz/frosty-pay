import { Bebas_Neue } from 'next/font/google'

const bebas = Bebas_Neue({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-bebas',
})

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`min-h-screen bg-[#0A0A0A] ${bebas.variable}`}>
      {children}
    </div>
  )
}

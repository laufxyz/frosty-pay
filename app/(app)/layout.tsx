import BottomNav from '@/components/ui/BottomNav'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0A0A0A]">
      {/* Extra padding so content clears the bottom nav */}
      <div className="pb-24">
        {children}
      </div>
      <BottomNav />
    </div>
  )
}

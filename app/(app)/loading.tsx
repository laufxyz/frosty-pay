export default function AppLoading() {
  return (
    <div className="flex flex-col min-h-screen px-5 pb-10">
      <div className="pt-14 pb-6 space-y-2">
        <div className="h-3 w-20 bg-[#1A1A1A] rounded animate-pulse" />
        <div className="h-7 w-36 bg-[#1A1A1A] rounded animate-pulse" />
      </div>
      <div className="grid grid-cols-2 gap-3 mb-6">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-[#111111] animate-pulse" style={{ opacity: 1 - i * 0.1 }} />
        ))}
      </div>
      <div className="space-y-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-16 rounded-2xl bg-[#111111] animate-pulse" style={{ opacity: 1 - i * 0.2 }} />
        ))}
      </div>
    </div>
  )
}

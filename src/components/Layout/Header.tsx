export function Header() {
  return (
    <header className="border-b border-f1-border bg-f1-dark sticky top-0 z-50">
      <div className="max-w-screen-2xl mx-auto px-4 py-3 flex items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-f1-red rounded flex items-center justify-center">
            <span className="text-white font-black text-xs tracking-tighter">F1</span>
          </div>
          <div>
            <h1 className="text-white font-bold text-lg leading-none">Dashboard</h1>
            <p className="text-f1-muted text-xs">Powered by OpenF1 API</p>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          <span className="text-f1-muted text-xs">openf1.org</span>
        </div>
      </div>
    </header>
  )
}
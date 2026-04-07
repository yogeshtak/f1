export function LoadingSpinner({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="w-10 h-10 border-2 border-f1-border border-t-f1-red rounded-full animate-spin" />
      <p className="text-f1-muted text-sm">{message}</p>
    </div>
  )
}

export function InlineSpinner() {
  return (
    <div className="w-4 h-4 border-2 border-f1-border border-t-f1-red rounded-full animate-spin inline-block" />
  )
}
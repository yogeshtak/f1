import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
}

export function EmptyState({ icon, title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
      {icon && <div className="text-f1-muted text-4xl mb-2">{icon}</div>}
      <p className="text-white font-medium">{title}</p>
      {description && <p className="text-f1-muted text-sm max-w-xs">{description}</p>}
    </div>
  )
}
import { clsx } from 'clsx'
import type { ReactNode } from 'react'

interface CardProps {
  title?: string
  children: ReactNode
  className?: string
  action?: ReactNode
}

export function Card({ title, children, className, action }: CardProps) {
  return (
    <div className={clsx('bg-f1-card border border-f1-border rounded-lg overflow-hidden', className)}>
      {title && (
        <div className="flex items-center justify-between px-4 py-3 border-b border-f1-border">
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">{title}</h3>
          {action && <div>{action}</div>}
        </div>
      )}
      <div className="p-4">{children}</div>
    </div>
  )
}
import { clsx } from 'clsx'

interface SelectProps {
  label: string
  value: string | number
  onChange: (value: string) => void
  options: { label: string; value: string | number }[]
  disabled?: boolean
  className?: string
}

export function Select({ label, value, onChange, options, disabled, className }: SelectProps) {
  return (
    <div className={clsx('flex flex-col gap-1', className)}>
      <label className="text-xs text-f1-muted uppercase tracking-wider font-medium">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={clsx(
          'bg-f1-card border border-f1-border text-white text-sm rounded px-3 py-2',
          'focus:outline-none focus:border-f1-red transition-colors',
          'disabled:opacity-40 disabled:cursor-not-allowed',
          'appearance-none cursor-pointer min-w-[160px]',
        )}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  )
}
import { useState } from 'react'
import { useRaceControl, useDrivers } from '../../hooks/useOpenF1'
import { Card } from '../ui/Card'
import { LoadingSpinner } from '../ui/LoadingSpinner'
import { EmptyState } from '../ui/EmptyState'
import { Flag, AlertTriangle, Info } from 'lucide-react'
import { clsx } from 'clsx'

const FLAG_STYLES: Record<string, { bg: string; text: string; border: string; label: string }> = {
  GREEN: { bg: 'bg-green-900/30', text: 'text-green-400', border: 'border-green-800', label: 'GREEN' },
  YELLOW: { bg: 'bg-yellow-900/30', text: 'text-yellow-400', border: 'border-yellow-800', label: 'YELLOW' },
  'DOUBLE YELLOW': { bg: 'bg-yellow-900/40', text: 'text-yellow-300', border: 'border-yellow-600', label: 'DBL YEL' },
  RED: { bg: 'bg-red-900/40', text: 'text-red-400', border: 'border-red-700', label: 'RED' },
  BLUE: { bg: 'bg-blue-900/30', text: 'text-blue-400', border: 'border-blue-800', label: 'BLUE' },
  CLEAR: { bg: 'bg-gray-900/20', text: 'text-gray-400', border: 'border-gray-700', label: 'CLEAR' },
  CHEQUERED: { bg: 'bg-gray-800/40', text: 'text-white', border: 'border-gray-500', label: 'CHEQUERED' },
  ORANGE: { bg: 'bg-orange-900/30', text: 'text-orange-400', border: 'border-orange-800', label: 'ORANGE' },
  BLACK: { bg: 'bg-gray-900/60', text: 'text-gray-200', border: 'border-gray-600', label: 'BLACK' },
  'BLACK AND WHITE': { bg: 'bg-gray-800/40', text: 'text-gray-300', border: 'border-gray-600', label: 'B&W' },
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Flag: <Flag size={14} />,
  CarEvent: <AlertTriangle size={14} />,
  SafetyCar: <AlertTriangle size={14} />,
  Other: <Info size={14} />,
  SessionStatus: <Info size={14} />,
}

const CATEGORIES = ['All', 'Flag', 'CarEvent', 'SafetyCar', 'SessionStatus', 'Other']

interface RaceControlProps {
  sessionKey: number
}

export function RaceControl({ sessionKey }: RaceControlProps) {
  const { data: raceControl, isLoading: loadingRC } = useRaceControl(sessionKey)
  const { data: drivers } = useDrivers(sessionKey)
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedFlag, setSelectedFlag] = useState<string | null>(null)

  const driverMap = Object.fromEntries((drivers ?? []).map((d) => [d.driver_number, d]))

  const filtered = (raceControl ?? [])
    .filter((e) => selectedCategory === 'All' || e.category === selectedCategory)
    .filter((e) => !selectedFlag || e.flag === selectedFlag)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

  // Summary stats
  const flagCounts = (raceControl ?? []).reduce((acc, e) => {
    if (e.flag) acc[e.flag] = (acc[e.flag] ?? 0) + 1
    return acc
  }, {} as Record<string, number>)

  if (loadingRC) return <LoadingSpinner message="Loading race control data..." />
  if (!raceControl?.length) return <EmptyState title="No race control data" icon={<Flag size={40} />} description="Race control messages will appear here" />

  return (
    <div className="space-y-6">
      {/* Flag summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {Object.entries(flagCounts).map(([flag, count]) => {
          const style = FLAG_STYLES[flag] ?? FLAG_STYLES.CLEAR
          return (
            <button
              key={flag}
              onClick={() => setSelectedFlag(selectedFlag === flag ? null : flag)}
              className={clsx(
                'p-3 rounded border text-center transition-all cursor-pointer',
                style.bg, style.border,
                selectedFlag === flag && 'ring-2 ring-white/30'
              )}
            >
              <p className={clsx('text-lg font-bold font-mono', style.text)}>{count}</p>
              <p className={clsx('text-xs mt-1', style.text)}>{style.label}</p>
            </button>
          )
        })}
      </div>

      {/* Category filter */}
      <Card title="Filter">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={clsx(
                'px-3 py-1.5 rounded border text-sm font-mono transition-all',
                selectedCategory === cat
                  ? 'border-f1-red bg-f1-red/20 text-white'
                  : 'border-f1-border text-f1-muted hover:text-white'
              )}
            >
              {cat}
            </button>
          ))}
          {selectedFlag && (
            <button
              onClick={() => setSelectedFlag(null)}
              className="px-3 py-1.5 rounded border border-f1-border text-sm text-f1-muted hover:text-white"
            >
              Clear flag filter ×
            </button>
          )}
        </div>
      </Card>

      {/* Events timeline */}
      <Card title={`Events (${filtered.length})`}>
        <div className="space-y-2 max-h-[600px] overflow-y-auto">
          {filtered.length === 0 && (
            <p className="text-f1-muted text-sm text-center py-8">No events match filter</p>
          )}
          {filtered.map((event, i) => {
            const flagStyle = event.flag ? (FLAG_STYLES[event.flag] ?? FLAG_STYLES.CLEAR) : null
            const driver = event.driver_number ? driverMap[event.driver_number] : null
            const icon = CATEGORY_ICONS[event.category] ?? <Info size={14} />

            return (
              <div
                key={i}
                className={clsx(
                  'flex gap-4 p-3 rounded border transition-colors hover:bg-white/5',
                  flagStyle ? clsx(flagStyle.bg, flagStyle.border) : 'bg-f1-dark border-f1-border/50'
                )}
              >
                {/* Time */}
                <div className="flex-shrink-0 w-20 text-right">
                  <p className="text-xs text-f1-muted font-mono">
                    {new Date(event.date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </p>
                  {event.lap_number && (
                    <p className="text-xs text-f1-muted font-mono">Lap {event.lap_number}</p>
                  )}
                </div>

                {/* Icon */}
                <div className={clsx('flex-shrink-0 mt-0.5', flagStyle?.text ?? 'text-f1-muted')}>
                  {icon}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-xs text-f1-muted uppercase tracking-wider">{event.category}</span>
                    {event.flag && (
                      <span className={clsx('text-xs font-bold px-1.5 py-0.5 rounded border', flagStyle?.text, flagStyle?.border, flagStyle?.bg)}>
                        {flagStyle?.label ?? event.flag}
                      </span>
                    )}
                    {event.sector && (
                      <span className="text-xs text-f1-muted">Sector {event.sector}</span>
                    )}
                    {driver && (
                      <span className="text-xs font-semibold text-white">
                        #{event.driver_number} {driver.name_acronym}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-white leading-snug">{event.message}</p>
                </div>
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
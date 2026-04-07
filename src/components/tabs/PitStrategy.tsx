import { useMemo } from 'react'
import { useDrivers, usePits, useStints, useLaps } from '../../hooks/useOpenF1'
import { Card } from '../ui/Card'
import { LoadingSpinner } from '../ui/LoadingSpinner'
import { EmptyState } from '../ui/EmptyState'
import type { Driver, Stint } from '../../types'

const COMPOUND_COLORS: Record<string, string> = {
  SOFT: '#da291c',
  MEDIUM: '#ffd700',
  HARD: '#f0f0f0',
  INTERMEDIATE: '#39b54a',
  WET: '#0067ff',
  UNKNOWN: '#6b7280',
}

const COMPOUND_LABEL: Record<string, string> = {
  SOFT: 'S',
  MEDIUM: 'M',
  HARD: 'H',
  INTERMEDIATE: 'I',
  WET: 'W',
  UNKNOWN: '?',
}

function teamColor(driver: Driver | undefined): string {
  return driver?.team_colour ? `#${driver.team_colour}` : '#6b7280'
}

interface PitStrategyProps {
  sessionKey: number
}

export function PitStrategy({ sessionKey }: PitStrategyProps) {
  const { data: drivers, isLoading: loadingDrivers } = useDrivers(sessionKey)
  const { data: pits, isLoading: loadingPits } = usePits(sessionKey)
  const { data: stints, isLoading: loadingStints } = useStints(sessionKey)
  const { data: laps, isLoading: loadingLaps } = useLaps(sessionKey)

  const isLoading = loadingDrivers || loadingPits || loadingStints || loadingLaps

  const driverMap = useMemo(() => {
    if (!drivers) return {}
    return Object.fromEntries(drivers.map((d) => [d.driver_number, d]))
  }, [drivers])

  const totalLaps = useMemo(() => {
    if (!laps) return 0
    return Math.max(...laps.map((l) => l.lap_number), 0)
  }, [laps])

  // Stints grouped by driver
  const stintsByDriver = useMemo(() => {
    if (!stints) return {}
    const grouped: Record<number, Stint[]> = {}
    for (const s of stints) {
      if (!grouped[s.driver_number]) grouped[s.driver_number] = []
      grouped[s.driver_number].push(s)
    }
    return grouped
  }, [stints])

  // Pit stops grouped by driver
  const pitsByDriver = useMemo(() => {
    if (!pits) return {}
    const grouped: Record<number, typeof pits> = {}
    for (const p of pits) {
      if (!grouped[p.driver_number]) grouped[p.driver_number] = []
      grouped[p.driver_number].push(p)
    }
    return grouped
  }, [pits])

  // Order drivers by number of stints, then driver number
  const orderedDrivers = useMemo(() => {
    if (!drivers) return []
    return [...drivers].sort((a, b) => {
      const aStints = stintsByDriver[a.driver_number]?.length ?? 0
      const bStints = stintsByDriver[b.driver_number]?.length ?? 0
      return bStints - aStints || a.driver_number - b.driver_number
    })
  }, [drivers, stintsByDriver])

  if (isLoading) return <LoadingSpinner message="Loading pit stop data..." />
  if (!drivers?.length) return <EmptyState title="No data available" />

  return (
    <div className="space-y-6">
      {/* Legend */}
      <Card title="Tyre Compounds">
        <div className="flex flex-wrap gap-4">
          {Object.entries(COMPOUND_COLORS).filter(([k]) => k !== 'UNKNOWN').map(([compound, color]) => (
            <div key={compound} className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-sm border-2" style={{ backgroundColor: color, borderColor: color }} />
              <span className="text-sm text-white">{compound}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Strategy visualization */}
      {totalLaps > 0 && (
        <Card title="Race Strategy">
          <div className="overflow-x-auto">
            <div className="min-w-[600px]">
              {/* Lap ruler */}
              <div className="flex items-center mb-3 pl-20">
                <div className="flex-1 flex">
                  {Array.from({ length: Math.min(10, totalLaps) }, (_, i) => {
                    const lap = Math.round(((i + 1) / 10) * totalLaps)
                    return (
                      <div key={i} className="flex-1 text-xs text-f1-muted text-center">
                        {lap}
                      </div>
                    )
                  })}
                </div>
              </div>
              <div className="text-xs text-f1-muted mb-2 pl-20">
                Laps →
              </div>

              {/* Driver rows */}
              <div className="space-y-1.5">
                {orderedDrivers.map((driver) => {
                  const driverStints = stintsByDriver[driver.driver_number] ?? []
                  const driverPits = pitsByDriver[driver.driver_number] ?? []

                  return (
                    <div key={driver.driver_number} className="flex items-center gap-2">
                      {/* Driver label */}
                      <div className="w-20 flex items-center gap-1.5 flex-shrink-0">
                        <div className="w-1 h-5 rounded-full flex-shrink-0" style={{ backgroundColor: teamColor(driver) }} />
                        <span className="text-xs font-mono text-white font-semibold">{driver.name_acronym}</span>
                      </div>

                      {/* Strategy bar */}
                      <div className="flex-1 relative h-6 bg-f1-border/30 rounded overflow-hidden">
                        {driverStints.map((stint) => {
                          const startPct = ((stint.lap_start - 1) / totalLaps) * 100
                          const endLap = Math.min(stint.lap_end ?? totalLaps, totalLaps)
                          const widthPct = ((endLap - stint.lap_start + 1) / totalLaps) * 100
                          const color = COMPOUND_COLORS[stint.compound] ?? COMPOUND_COLORS.UNKNOWN
                          const label = COMPOUND_LABEL[stint.compound] ?? '?'
                          return (
                            <div
                              key={stint.stint_number}
                              className="absolute top-0 h-full flex items-center justify-center text-xs font-bold"
                              style={{
                                left: `${startPct}%`,
                                width: `${widthPct}%`,
                                backgroundColor: color,
                                color: ['MEDIUM', 'HARD'].includes(stint.compound) ? '#000' : '#fff',
                                fontSize: 10,
                              }}
                              title={`${stint.compound} | Laps ${stint.lap_start}–${stint.lap_end ?? '?'} | Age: ${stint.tyre_age_at_start}`}
                            >
                              {widthPct > 4 ? label : ''}
                            </div>
                          )
                        })}

                        {/* Pit markers */}
                        {driverPits.map((pit) => {
                          const pct = ((pit.lap_number - 1) / totalLaps) * 100
                          return (
                            <div
                              key={pit.lap_number}
                              className="absolute top-0 h-full w-0.5 bg-white/80 z-10"
                              style={{ left: `${pct}%` }}
                              title={`Pit lap ${pit.lap_number} — ${pit.pit_duration?.toFixed(1)}s`}
                            />
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="mt-3 flex items-center gap-4 text-xs text-f1-muted">
                <div className="flex items-center gap-1.5">
                  <div className="w-0.5 h-4 bg-white/80" />
                  <span>Pit stop</span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Pit stop times table */}
      {pits && pits.length > 0 && (
        <Card title="Pit Stop Times">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-f1-muted text-xs uppercase tracking-wider border-b border-f1-border">
                  <th className="text-left py-2 pr-4">Driver</th>
                  <th className="text-left py-2 pr-4">Team</th>
                  <th className="text-right py-2 pr-4">Lap</th>
                  <th className="text-right py-2 pr-4">Pit Duration</th>
                  <th className="text-right py-2">Tyre In → Out</th>
                </tr>
              </thead>
              <tbody>
                {[...pits]
                  .sort((a, b) => a.lap_number - b.lap_number)
                  .map((pit, i) => {
                    const driver = driverMap[pit.driver_number]
                    const driverStints = stintsByDriver[pit.driver_number] ?? []
                    const stintIn = driverStints.find((s) => s.lap_end === pit.lap_number)
                    const stintOut = driverStints.find((s) => s.lap_start === pit.lap_number + 1)
                    return (
                      <tr key={i} className="border-b border-f1-border/30 hover:bg-white/5">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <div className="w-1 h-6 rounded-full" style={{ backgroundColor: teamColor(driver) }} />
                            <span className="font-semibold text-white">{driver?.name_acronym ?? pit.driver_number}</span>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-f1-muted text-xs">{driver?.team_name}</td>
                        <td className="py-3 pr-4 text-right font-mono">{pit.lap_number}</td>
                        <td className="py-3 pr-4 text-right font-mono font-semibold text-white">
                          {pit.pit_duration ? `${pit.pit_duration.toFixed(1)}s` : '—'}
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {stintIn && (
                              <span className="px-1.5 py-0.5 rounded text-xs font-bold"
                                style={{
                                  backgroundColor: COMPOUND_COLORS[stintIn.compound],
                                  color: ['MEDIUM', 'HARD'].includes(stintIn.compound) ? '#000' : '#fff',
                                }}>
                                {stintIn.compound.slice(0, 1)}
                              </span>
                            )}
                            <span className="text-f1-muted">→</span>
                            {stintOut && (
                              <span className="px-1.5 py-0.5 rounded text-xs font-bold"
                                style={{
                                  backgroundColor: COMPOUND_COLORS[stintOut.compound],
                                  color: ['MEDIUM', 'HARD'].includes(stintOut.compound) ? '#000' : '#fff',
                                }}>
                                {stintOut.compound.slice(0, 1)}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Per-driver stint details */}
      {stints && stints.length > 0 && (
        <Card title="Stint Details">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-f1-muted text-xs uppercase tracking-wider border-b border-f1-border">
                  <th className="text-left py-2 pr-4">Driver</th>
                  <th className="text-center py-2 pr-4">Stint</th>
                  <th className="text-center py-2 pr-4">Compound</th>
                  <th className="text-right py-2 pr-4">Start Lap</th>
                  <th className="text-right py-2 pr-4">End Lap</th>
                  <th className="text-right py-2 pr-4">Length</th>
                  <th className="text-right py-2">Tyre Age</th>
                </tr>
              </thead>
              <tbody>
                {[...stints]
                  .sort((a, b) => a.driver_number - b.driver_number || a.stint_number - b.stint_number)
                  .map((stint, i) => {
                    const driver = driverMap[stint.driver_number]
                    const stintLen = stint.lap_end ? stint.lap_end - stint.lap_start + 1 : null
                    return (
                      <tr key={i} className="border-b border-f1-border/30 hover:bg-white/5">
                        <td className="py-2.5 pr-4">
                          <div className="flex items-center gap-2">
                            <div className="w-1 h-5 rounded-full" style={{ backgroundColor: teamColor(driver) }} />
                            <span className="font-semibold text-white text-xs">{driver?.name_acronym ?? stint.driver_number}</span>
                          </div>
                        </td>
                        <td className="py-2.5 pr-4 text-center text-f1-muted text-xs">{stint.stint_number}</td>
                        <td className="py-2.5 pr-4 text-center">
                          <span className="px-2 py-0.5 rounded text-xs font-bold"
                            style={{
                              backgroundColor: COMPOUND_COLORS[stint.compound],
                              color: ['MEDIUM', 'HARD'].includes(stint.compound) ? '#000' : '#fff',
                            }}>
                            {stint.compound.slice(0, 4)}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 text-right font-mono text-xs">{stint.lap_start}</td>
                        <td className="py-2.5 pr-4 text-right font-mono text-xs">{stint.lap_end ?? '—'}</td>
                        <td className="py-2.5 pr-4 text-right font-mono text-xs">{stintLen ? `${stintLen} laps` : '—'}</td>
                        <td className="py-2.5 text-right font-mono text-xs text-f1-muted">{stint.tyre_age_at_start}</td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
import { useMemo } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { useDrivers, useLaps, usePositions } from '../../hooks/useOpenF1'
import { Card } from '../ui/Card'
import { LoadingSpinner } from '../ui/LoadingSpinner'
import { EmptyState } from '../ui/EmptyState'
import type { Driver } from '../../types'

function formatTime(seconds: number | null): string {
  if (seconds == null) return '—'
  const m = Math.floor(seconds / 60)
  const s = (seconds % 60).toFixed(3).padStart(6, '0')
  return m > 0 ? `${m}:${s}` : `${s}s`
}

function teamColor(driver: Driver): string {
  return driver.team_colour ? `#${driver.team_colour}` : '#6b7280'
}

interface RaceOverviewProps {
  sessionKey: number
}

export function RaceOverview({ sessionKey }: RaceOverviewProps) {
  const { data: drivers, isLoading: loadingDrivers } = useDrivers(sessionKey)
  const { data: laps, isLoading: loadingLaps } = useLaps(sessionKey)
  const { data: positions, isLoading: loadingPos } = usePositions(sessionKey)

  const isLoading = loadingDrivers || loadingLaps || loadingPos

  const driverMap = useMemo(() => {
    if (!drivers) return {}
    return Object.fromEntries(drivers.map((d) => [d.driver_number, d]))
  }, [drivers])

  // Final standings: last known position per driver
  const standings = useMemo(() => {
    if (!positions || !drivers) return []
    const lastPos: Record<number, number> = {}
    for (const p of positions) {
      lastPos[p.driver_number] = p.position
    }
    return Object.entries(lastPos)
      .map(([num, pos]) => ({ driverNumber: Number(num), position: pos }))
      .sort((a, b) => a.position - b.position)
  }, [positions, drivers])

  // Fastest lap per driver
  const fastestLaps = useMemo(() => {
    if (!laps) return {}
    const best: Record<number, number> = {}
    for (const lap of laps) {
      if (lap.lap_duration && (!best[lap.driver_number] || lap.lap_duration < best[lap.driver_number])) {
        best[lap.driver_number] = lap.lap_duration
      }
    }
    return best
  }, [laps])

  const overallFastest = useMemo(
    () => Math.min(...Object.values(fastestLaps).filter(Boolean)),
    [fastestLaps]
  )

  // Total laps per driver
  const totalLaps = useMemo(() => {
    if (!laps) return {}
    const counts: Record<number, number> = {}
    for (const lap of laps) {
      counts[lap.driver_number] = Math.max(counts[lap.driver_number] ?? 0, lap.lap_number)
    }
    return counts
  }, [laps])

  // Position chart data: position per lap
  const positionChartData = useMemo(() => {
    if (!positions || !drivers) return []
    // Get max laps
    const maxLaps = Math.max(...Object.values(totalLaps), 0)
    if (maxLaps === 0) return []

    // For each lap, find position of each driver (use laps from laps data as proxy)
    // Build position snapshots keyed by lap (using laps data timing)
    const lapPositions: Record<number, Record<number, number>> = {}
    // Use positions sorted by date, reconstruct per-lap positions
    const sortedPos = [...positions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

    // Match positions to laps by interpolating
    const lapTimes: Record<number, Record<number, string>> = {}
    if (laps) {
      for (const lap of laps) {
        if (!lapTimes[lap.lap_number]) lapTimes[lap.lap_number] = {}
        lapTimes[lap.lap_number][lap.driver_number] = lap.date_start
      }
    }

    // For each lap, take the position each driver had at that lap start
    const driverCurrentPos: Record<number, number> = {}
    let posIdx = 0

    for (let lapNum = 1; lapNum <= maxLaps; lapNum++) {
      lapPositions[lapNum] = {}
      // Advance positions based on lap start times
      const lapStartTimes = lapTimes[lapNum] ?? {}
      const anyTime = Object.values(lapStartTimes)[0]
      if (anyTime) {
        const lapTime = new Date(anyTime).getTime()
        while (posIdx < sortedPos.length && new Date(sortedPos[posIdx].date).getTime() <= lapTime) {
          driverCurrentPos[sortedPos[posIdx].driver_number] = sortedPos[posIdx].position
          posIdx++
        }
      }
      drivers.forEach((d) => {
        if (driverCurrentPos[d.driver_number] != null) {
          lapPositions[lapNum][d.driver_number] = driverCurrentPos[d.driver_number]
        }
      })
    }

    return Array.from({ length: maxLaps }, (_, i) => {
      const lap = i + 1
      const entry: Record<string, number> = { lap }
      drivers.forEach((d) => {
        if (lapPositions[lap]?.[d.driver_number] != null) {
          entry[d.name_acronym] = lapPositions[lap][d.driver_number]
        }
      })
      return entry
    })
  }, [positions, drivers, totalLaps, laps])

  if (isLoading) return <LoadingSpinner message="Loading race data..." />
  if (!drivers?.length) return <EmptyState title="No driver data available" description="Select a session to view race overview" />

  return (
    <div className="space-y-6">
      {/* Final standings */}
      <Card title="Final Standings">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-f1-muted text-xs uppercase tracking-wider border-b border-f1-border">
                <th className="text-left py-2 pr-4 w-10">Pos</th>
                <th className="text-left py-2 pr-4">Driver</th>
                <th className="text-left py-2 pr-4">Team</th>
                <th className="text-right py-2 pr-4">Laps</th>
                <th className="text-right py-2 pr-4">Best Lap</th>
                <th className="text-right py-2">Gap to Fastest</th>
              </tr>
            </thead>
            <tbody>
              {standings.map(({ driverNumber, position }) => {
                const driver = driverMap[driverNumber]
                if (!driver) return null
                const best = fastestLaps[driverNumber]
                const gap = best && overallFastest ? best - overallFastest : null
                const isFastest = best === overallFastest
                return (
                  <tr key={driverNumber} className="border-b border-f1-border/50 hover:bg-white/5 transition-colors">
                    <td className="py-3 pr-4">
                      <span className={`font-mono font-bold text-base ${position <= 3 ? 'text-f1-red' : 'text-white'}`}>
                        {position}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-1 h-8 rounded-full flex-shrink-0"
                          style={{ backgroundColor: teamColor(driver) }}
                        />
                        <div>
                          <p className="font-semibold text-white">{driver.full_name}</p>
                          <p className="text-f1-muted text-xs font-mono">{driver.name_acronym}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="text-f1-muted text-xs">{driver.team_name}</span>
                    </td>
                    <td className="py-3 pr-4 text-right font-mono">{totalLaps[driverNumber] ?? '—'}</td>
                    <td className="py-3 pr-4 text-right font-mono">
                      <span className={isFastest ? 'text-purple-400 font-bold' : 'text-white'}>
                        {formatTime(best ?? null)}
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono text-f1-muted">
                      {gap != null && gap > 0 ? `+${gap.toFixed(3)}` : isFastest ? <span className="text-purple-400">FASTEST</span> : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Position chart */}
      {positionChartData.length > 0 && drivers.length > 0 && (
        <Card title="Position by Lap">
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={positionChartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <XAxis
                dataKey="lap"
                stroke="#6b7280"
                tick={{ fill: '#6b7280', fontSize: 11 }}
                label={{ value: 'Lap', position: 'insideBottom', offset: -2, fill: '#6b7280', fontSize: 11 }}
              />
              <YAxis
                reversed
                domain={[1, drivers.length]}
                tickCount={drivers.length}
                stroke="#6b7280"
                tick={{ fill: '#6b7280', fontSize: 11 }}
              />
              <Tooltip
                contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 6 }}
                labelStyle={{ color: '#9ca3af', fontSize: 12 }}
                itemStyle={{ fontSize: 12 }}
                formatter={(value: number) => [`P${value}`, '']}
                labelFormatter={(l) => `Lap ${l}`}
              />
              <Legend
                wrapperStyle={{ fontSize: 11, paddingTop: 16 }}
                formatter={(value) => <span style={{ color: '#9ca3af' }}>{value}</span>}
              />
              {drivers.slice(0, 20).map((d) => (
                <Line
                  key={d.driver_number}
                  type="monotone"
                  dataKey={d.name_acronym}
                  stroke={teamColor(d)}
                  strokeWidth={1.5}
                  dot={false}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}
    </div>
  )
}
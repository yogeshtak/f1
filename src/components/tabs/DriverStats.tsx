import { useState, useMemo } from 'react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, ScatterChart, Scatter, CartesianGrid
} from 'recharts'
import { useDrivers, useLaps } from '../../hooks/useOpenF1'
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
  return driver.team_colour ? `#${driver.team_colour}` : '#e10600'
}

interface DriverStatsProps {
  sessionKey: number
}

export function DriverStats({ sessionKey }: DriverStatsProps) {
  const { data: drivers, isLoading: loadingDrivers } = useDrivers(sessionKey)
  const { data: allLaps, isLoading: loadingLaps } = useLaps(sessionKey)

  const [selectedDrivers, setSelectedDrivers] = useState<number[]>([])
  const [_compareMode] = useState(false)

  const isLoading = loadingDrivers || loadingLaps

  // Auto-select first driver
  const activeDrivers = useMemo(() => {
    if (!drivers) return []
    if (selectedDrivers.length > 0) return selectedDrivers
    return drivers.slice(0, 1).map((d) => d.driver_number)
  }, [drivers, selectedDrivers])

  const driverMap = useMemo(() => {
    if (!drivers) return {}
    return Object.fromEntries(drivers.map((d) => [d.driver_number, d]))
  }, [drivers])

  // Laps by driver
  const lapsByDriver = useMemo(() => {
    if (!allLaps) return {}
    const grouped: Record<number, typeof allLaps> = {}
    for (const lap of allLaps) {
      if (!grouped[lap.driver_number]) grouped[lap.driver_number] = []
      grouped[lap.driver_number].push(lap)
    }
    // Sort by lap number
    Object.values(grouped).forEach((laps) => laps.sort((a, b) => a.lap_number - b.lap_number))
    return grouped
  }, [allLaps])

  // Lap time chart data (all active drivers)
  const lapChartData = useMemo(() => {
    const driverLaps = activeDrivers.map((dn) => lapsByDriver[dn] ?? [])
    const maxLap = Math.max(...driverLaps.flatMap((laps) => laps.map((l) => l.lap_number)), 0)
    return Array.from({ length: maxLap }, (_, i) => {
      const lap = i + 1
      const entry: Record<string, number | null> = { lap }
      activeDrivers.forEach((dn) => {
        const lapData = (lapsByDriver[dn] ?? []).find((l) => l.lap_number === lap)
        entry[driverMap[dn]?.name_acronym ?? String(dn)] =
          lapData?.lap_duration && !lapData.is_pit_out_lap ? lapData.lap_duration : null
      })
      return entry
    })
  }, [activeDrivers, lapsByDriver, driverMap])

  // Stats per selected primary driver
  const primaryDriver = activeDrivers[0]
  const primaryLaps = lapsByDriver[primaryDriver] ?? []
  const validLaps = primaryLaps.filter((l) => l.lap_duration && !l.is_pit_out_lap)
  const fastestLap = validLaps.reduce((best, l) => (!best || (l.lap_duration! < best.lap_duration!)) ? l : best, validLaps[0])
  const avgLapTime = validLaps.length ? validLaps.reduce((s, l) => s + l.lap_duration!, 0) / validLaps.length : null

  // Sector comparison data (bar chart)
  const sectorData = useMemo(() => {
    return activeDrivers.map((dn) => {
      const laps = (lapsByDriver[dn] ?? []).filter((l) => l.lap_duration && !l.is_pit_out_lap)
      const bestS1 = laps.reduce((b, l) => l.duration_sector_1 && (!b || l.duration_sector_1 < b) ? l.duration_sector_1 : b, null as number | null)
      const bestS2 = laps.reduce((b, l) => l.duration_sector_2 && (!b || l.duration_sector_2 < b) ? l.duration_sector_2 : b, null as number | null)
      const bestS3 = laps.reduce((b, l) => l.duration_sector_3 && (!b || l.duration_sector_3 < b) ? l.duration_sector_3 : b, null as number | null)
      const driver = driverMap[dn]
      return {
        name: driver?.name_acronym ?? String(dn),
        color: teamColor(driver!),
        S1: bestS1 ? Number(bestS1.toFixed(3)) : 0,
        S2: bestS2 ? Number(bestS2.toFixed(3)) : 0,
        S3: bestS3 ? Number(bestS3.toFixed(3)) : 0,
      }
    })
  }, [activeDrivers, lapsByDriver, driverMap])

  // Speed trap scatter data
  const speedData = useMemo(() => {
    return activeDrivers.flatMap((dn) => {
      return (lapsByDriver[dn] ?? [])
        .filter((l) => l.st_speed && l.lap_duration)
        .map((l) => ({
          lapTime: Number(l.lap_duration!.toFixed(3)),
          speed: l.st_speed!,
          driver: driverMap[dn]?.name_acronym ?? String(dn),
          color: teamColor(driverMap[dn]!),
        }))
    })
  }, [activeDrivers, lapsByDriver, driverMap])

  const toggleDriver = (dn: number) => {
    setSelectedDrivers((prev) => {
      if (prev.includes(dn)) {
        const next = prev.filter((x) => x !== dn)
        return next.length === 0 ? [dn] : next
      }
      if (_compareMode) return [...prev.slice(-1), dn]
      return [...prev, dn].slice(-3)
    })
  }

  if (isLoading) return <LoadingSpinner message="Loading driver stats..." />
  if (!drivers?.length) return <EmptyState title="No driver data" />

  const primaryDriverObj = driverMap[primaryDriver]

  return (
    <div className="space-y-6">
      {/* Driver selector */}
      <Card title="Select Drivers (up to 3)">
        <div className="flex flex-wrap gap-2">
          {drivers.map((d) => {
            const isActive = activeDrivers.includes(d.driver_number)
            return (
              <button
                key={d.driver_number}
                onClick={() => toggleDriver(d.driver_number)}
                className="flex items-center gap-2 px-3 py-2 rounded border transition-all text-sm"
                style={{
                  borderColor: isActive ? `#${d.team_colour}` : '#2a2a2a',
                  backgroundColor: isActive ? `#${d.team_colour}20` : 'transparent',
                }}
              >
                {d.headshot_url && (
                  <img src={d.headshot_url} alt={d.name_acronym} className="w-6 h-6 rounded-full object-cover" />
                )}
                <span className="font-mono text-xs text-f1-muted">{d.driver_number}</span>
                <span className="font-semibold text-white">{d.name_acronym}</span>
              </button>
            )
          })}
        </div>
      </Card>

      {/* Stats summary */}
      {primaryDriverObj && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Driver', value: primaryDriverObj.full_name },
            { label: 'Team', value: primaryDriverObj.team_name },
            { label: 'Best Lap', value: formatTime(fastestLap?.lap_duration ?? null) },
            { label: 'Avg Lap Time', value: formatTime(avgLapTime) },
          ].map(({ label, value }) => (
            <Card key={label}>
              <p className="text-f1-muted text-xs uppercase tracking-wider mb-1">{label}</p>
              <p className="text-white font-semibold font-mono text-sm truncate" title={value}>{value}</p>
            </Card>
          ))}
        </div>
      )}

      {/* Lap time chart */}
      {lapChartData.length > 0 && (
        <Card title="Lap Time Progression">
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={lapChartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
              <XAxis dataKey="lap" stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 11 }}
                label={{ value: 'Lap', position: 'insideBottom', offset: -2, fill: '#6b7280', fontSize: 11 }} />
              <YAxis
                stroke="#6b7280"
                tick={{ fill: '#6b7280', fontSize: 11 }}
                tickFormatter={(v) => formatTime(v)}
                width={70}
              />
              <Tooltip
                contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 6 }}
                labelFormatter={(l) => `Lap ${l}`}
                formatter={(v: number, name: string) => [formatTime(v), name]}
              />
              {activeDrivers.map((dn) => {
                const driver = driverMap[dn]
                return (
                  <Line
                    key={dn}
                    type="monotone"
                    dataKey={driver?.name_acronym ?? String(dn)}
                    stroke={teamColor(driver!)}
                    strokeWidth={2}
                    dot={false}
                    connectNulls={false}
                  />
                )
              })}
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Sector times */}
      {sectorData.length > 0 && (
        <Card title="Best Sector Times">
          <div className="space-y-4">
            {(['S1', 'S2', 'S3'] as const).map((sector) => (
              <div key={sector}>
                <p className="text-f1-muted text-xs mb-2 uppercase tracking-wider">{sector === 'S1' ? 'Sector 1' : sector === 'S2' ? 'Sector 2' : 'Sector 3'}</p>
                <ResponsiveContainer width="100%" height={60}>
                  <BarChart data={sectorData} layout="vertical" margin={{ left: 0, right: 40 }}>
                    <XAxis type="number" domain={['auto', 'auto']} hide />
                    <YAxis type="category" dataKey="name" tick={{ fill: '#9ca3af', fontSize: 12 }} width={40} />
                    <Tooltip
                      contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 6 }}
                      formatter={(v: number) => [`${v.toFixed(3)}s`]}
                    />
                    <Bar dataKey={sector} radius={[0, 4, 4, 0]}>
                      {sectorData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Speed trap scatter */}
      {speedData.length > 0 && (
        <Card title="Speed Trap vs Lap Time">
          <ResponsiveContainer width="100%" height={280}>
            <ScatterChart margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
              <CartesianGrid stroke="#2a2a2a" strokeDasharray="3 3" />
              <XAxis
                dataKey="lapTime"
                type="number"
                name="Lap Time"
                domain={['auto', 'auto']}
                stroke="#6b7280"
                tick={{ fill: '#6b7280', fontSize: 11 }}
                tickFormatter={(v) => formatTime(v)}
                label={{ value: 'Lap Time', position: 'insideBottom', offset: -10, fill: '#6b7280', fontSize: 11 }}
              />
              <YAxis
                dataKey="speed"
                type="number"
                name="Speed"
                stroke="#6b7280"
                tick={{ fill: '#6b7280', fontSize: 11 }}
                label={{ value: 'Speed (km/h)', angle: -90, position: 'insideLeft', fill: '#6b7280', fontSize: 11 }}
              />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 6 }}
                formatter={(v: number, name: string) => [name === 'lapTime' ? formatTime(v) : `${v} km/h`, name === 'lapTime' ? 'Lap Time' : 'Speed']}
              />
              {activeDrivers.map((dn) => {
                const driver = driverMap[dn]
                const driverSpeedData = speedData.filter((d) => d.driver === driver?.name_acronym)
                return (
                  <Scatter
                    key={dn}
                    name={driver?.name_acronym}
                    data={driverSpeedData}
                    fill={teamColor(driver!)}
                    opacity={0.7}
                  />
                )
              })}
            </ScatterChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Lap by lap table */}
      {validLaps.length > 0 && (
        <Card title={`Lap Details — ${primaryDriverObj?.name_acronym ?? ''}`}>
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-f1-card">
                <tr className="text-f1-muted text-xs uppercase tracking-wider border-b border-f1-border">
                  <th className="text-right py-2 pr-4">Lap</th>
                  <th className="text-right py-2 pr-4">Time</th>
                  <th className="text-right py-2 pr-4">S1</th>
                  <th className="text-right py-2 pr-4">S2</th>
                  <th className="text-right py-2 pr-4">S3</th>
                  <th className="text-right py-2 pr-4">Speed Trap</th>
                  <th className="text-right py-2">I1 Speed</th>
                </tr>
              </thead>
              <tbody>
                {primaryLaps.map((lap) => {
                  const isFastest = lap === fastestLap
                  return (
                    <tr
                      key={lap.lap_number}
                      className={`border-b border-f1-border/30 text-xs font-mono ${lap.is_pit_out_lap ? 'opacity-40' : ''} ${isFastest ? 'bg-purple-900/20' : 'hover:bg-white/5'}`}
                    >
                      <td className="py-2 pr-4 text-right text-f1-muted">{lap.lap_number}</td>
                      <td className={`py-2 pr-4 text-right font-semibold ${isFastest ? 'text-purple-400' : 'text-white'}`}>
                        {formatTime(lap.lap_duration ?? null)}
                      </td>
                      <td className="py-2 pr-4 text-right text-white">{formatTime(lap.duration_sector_1 ?? null)}</td>
                      <td className="py-2 pr-4 text-right text-white">{formatTime(lap.duration_sector_2 ?? null)}</td>
                      <td className="py-2 pr-4 text-right text-white">{formatTime(lap.duration_sector_3 ?? null)}</td>
                      <td className="py-2 pr-4 text-right text-cyan-400">{lap.st_speed ? `${lap.st_speed} km/h` : '—'}</td>
                      <td className="py-2 text-right text-cyan-400">{lap.i1_speed ? `${lap.i1_speed} km/h` : '—'}</td>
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
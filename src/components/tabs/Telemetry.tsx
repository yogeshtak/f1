import { useState, useMemo } from 'react'
import {
  ComposedChart, Line, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine
} from 'recharts'
import { useDrivers, useLaps, useCarData } from '../../hooks/useOpenF1'
import { Card } from '../ui/Card'
import { LoadingSpinner } from '../ui/LoadingSpinner'
import { EmptyState } from '../ui/EmptyState'
import type { Driver } from '../../types'

function teamColor(driver: Driver | undefined): string {
  return driver?.team_colour ? `#${driver.team_colour}` : '#e10600'
}

interface TelemetryProps {
  sessionKey: number
}

export function Telemetry({ sessionKey }: TelemetryProps) {
  const { data: drivers } = useDrivers(sessionKey)
  const { data: allLaps, isLoading: loadingLaps } = useLaps(sessionKey)
  const [selectedDriver, setSelectedDriver] = useState<number | null>(null)
  const [selectedLap, setSelectedLap] = useState<number | null>(null)
  const [compareDriver, setCompareDriver] = useState<number | null>(null)

  const driverMap = useMemo(() => {
    if (!drivers) return {}
    return Object.fromEntries(drivers.map((d) => [d.driver_number, d]))
  }, [drivers])

  const primaryDriverNum = selectedDriver ?? drivers?.[0]?.driver_number ?? null

  const lapsByDriver = useMemo(() => {
    if (!allLaps) return {}
    const grouped: Record<number, typeof allLaps> = {}
    for (const lap of allLaps) {
      if (!grouped[lap.driver_number]) grouped[lap.driver_number] = []
      grouped[lap.driver_number].push(lap)
    }
    return grouped
  }, [allLaps])

  const primaryLaps = primaryDriverNum ? (lapsByDriver[primaryDriverNum] ?? []).filter((l) => !l.is_pit_out_lap && l.lap_duration) : []
  const activeLapNum = selectedLap ?? primaryLaps[0]?.lap_number ?? null
  const activeLap = primaryLaps.find((l) => l.lap_number === activeLapNum)

  // Fetch telemetry for primary driver
  const { data: carData, isLoading: loadingCar } = useCarData(
    sessionKey,
    primaryDriverNum,
    activeLap?.date_start,
    activeLap ? new Date(new Date(activeLap.date_start).getTime() + (activeLap.lap_duration ?? 120) * 1000 + 5000).toISOString() : undefined
  )

  // Fetch telemetry for compare driver
  const compareDriverLaps = compareDriver ? (lapsByDriver[compareDriver] ?? []).filter((l) => !l.is_pit_out_lap && l.lap_duration) : []
  const compareLap = compareDriverLaps.find((l) => l.lap_number === activeLapNum) ?? compareDriverLaps[0]
  const { data: compareCarData, isLoading: loadingCompare } = useCarData(
    sessionKey,
    compareDriver,
    compareLap?.date_start,
    compareLap
      ? new Date(new Date(compareLap.date_start).getTime() + (compareLap.lap_duration ?? 120) * 1000 + 5000).toISOString()
      : undefined
  )

  // Process telemetry: normalize by elapsed seconds
  const telemetryData = useMemo(() => {
    if (!carData?.length || !activeLap) return []
    const startTime = new Date(activeLap.date_start).getTime()
    const lapDuration = (activeLap.lap_duration ?? 120) * 1000

    const primaryPoints = carData
      .map((d) => ({
        t: (new Date(d.date).getTime() - startTime) / 1000,
        speed: d.speed,
        throttle: d.throttle,
        brake: d.brake ? 100 : 0,
        gear: d.n_gear,
        drs: d.drs >= 8 ? 1 : 0,
        rpm: d.rpm,
      }))
      .filter((d) => d.t >= 0 && d.t <= lapDuration / 1000 + 2)
      .sort((a, b) => a.t - b.t)

    if (!compareCarData?.length || !compareLap) return primaryPoints.map((p) => ({ ...p }))

    const compareStart = new Date(compareLap.date_start).getTime()
    const compareMap = new Map(
      compareCarData.map((d) => [(new Date(d.date).getTime() - compareStart) / 1000, d])
    )

    return primaryPoints.map((p) => {
      // Find closest compare point
      const keys = [...compareMap.keys()].sort((a, b) => Math.abs(a - p.t) - Math.abs(b - p.t))
      const closest = keys[0] != null ? compareMap.get(keys[0]) : null
      return {
        ...p,
        cmpSpeed: closest?.speed ?? null,
        cmpThrottle: closest?.throttle ?? null,
        cmpBrake: closest?.brake ? 100 : 0,
        cmpGear: closest?.n_gear ?? null,
      }
    })
  }, [carData, activeLap, compareCarData, compareLap])

  const primaryDriver = primaryDriverNum ? driverMap[primaryDriverNum] : undefined
  const compareDriverObj = compareDriver ? driverMap[compareDriver] : undefined

  if (loadingLaps) return <LoadingSpinner message="Loading session laps..." />
  if (!drivers?.length) return <EmptyState title="No driver data available" />

  const isLoadingTelemetry = loadingCar || loadingCompare

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card title="Telemetry Controls">
        <div className="flex flex-wrap gap-6">
          <div>
            <p className="text-xs text-f1-muted uppercase tracking-wider mb-2">Driver</p>
            <div className="flex flex-wrap gap-2">
              {drivers.map((d) => (
                <button
                  key={d.driver_number}
                  onClick={() => { setSelectedDriver(d.driver_number); setSelectedLap(null) }}
                  className="px-3 py-1.5 rounded border text-sm font-mono transition-all"
                  style={{
                    borderColor: primaryDriverNum === d.driver_number ? `#${d.team_colour}` : '#2a2a2a',
                    backgroundColor: primaryDriverNum === d.driver_number ? `#${d.team_colour}25` : 'transparent',
                    color: primaryDriverNum === d.driver_number ? 'white' : '#9ca3af',
                  }}
                >
                  {d.name_acronym}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs text-f1-muted uppercase tracking-wider mb-2">Compare vs</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setCompareDriver(null)}
                className={`px-3 py-1.5 rounded border text-sm font-mono transition-all ${compareDriver === null ? 'border-white/40 text-white' : 'border-f1-border text-f1-muted'}`}
              >
                None
              </button>
              {drivers.filter((d) => d.driver_number !== primaryDriverNum).map((d) => (
                <button
                  key={d.driver_number}
                  onClick={() => setCompareDriver(d.driver_number)}
                  className="px-3 py-1.5 rounded border text-sm font-mono transition-all"
                  style={{
                    borderColor: compareDriver === d.driver_number ? `#${d.team_colour}` : '#2a2a2a',
                    backgroundColor: compareDriver === d.driver_number ? `#${d.team_colour}25` : 'transparent',
                    color: compareDriver === d.driver_number ? 'white' : '#9ca3af',
                  }}
                >
                  {d.name_acronym}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs text-f1-muted uppercase tracking-wider mb-2">Lap</p>
            <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
              {primaryLaps.map((l) => (
                <button
                  key={l.lap_number}
                  onClick={() => setSelectedLap(l.lap_number)}
                  className={`px-2 py-1 rounded text-xs font-mono transition-all ${activeLapNum === l.lap_number ? 'bg-f1-red text-white' : 'border border-f1-border text-f1-muted hover:text-white'}`}
                >
                  {l.lap_number}
                </button>
              ))}
            </div>
          </div>
        </div>

        {activeLap && (
          <div className="mt-4 flex gap-6 text-sm">
            <div>
              <span className="text-f1-muted text-xs">Lap Time: </span>
              <span className="font-mono text-white font-semibold">
                {activeLap.lap_duration ? `${Math.floor(activeLap.lap_duration / 60)}:${(activeLap.lap_duration % 60).toFixed(3).padStart(6, '0')}` : '—'}
              </span>
            </div>
            {compareLap && (
              <div>
                <span className="text-f1-muted text-xs">Compare: </span>
                <span className="font-mono text-white font-semibold">
                  {compareLap.lap_duration ? `${Math.floor(compareLap.lap_duration / 60)}:${(compareLap.lap_duration % 60).toFixed(3).padStart(6, '0')}` : '—'}
                </span>
              </div>
            )}
          </div>
        )}
      </Card>

      {isLoadingTelemetry && <LoadingSpinner message="Fetching telemetry data..." />}

      {!isLoadingTelemetry && telemetryData.length === 0 && activeLap && (
        <EmptyState title="No telemetry data for this lap" description="Car data may not be available for all laps" />
      )}

      {!isLoadingTelemetry && telemetryData.length > 0 && (
        <>
          {/* Speed Trace */}
          <Card title="Speed (km/h)">
            <ResponsiveContainer width="100%" height={200}>
              <ComposedChart data={telemetryData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <XAxis dataKey="t" stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 10 }}
                  tickFormatter={(v) => `${v.toFixed(0)}s`} />
                <YAxis stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 10 }} domain={[0, 380]} />
                <Tooltip
                  contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 6, fontSize: 11 }}
                  labelFormatter={(v) => `${Number(v).toFixed(1)}s`}
                />
                <Line type="monotone" dataKey="speed" stroke={teamColor(primaryDriver)} strokeWidth={1.5} dot={false} name={primaryDriver?.name_acronym ?? 'Speed'} />
                {compareDriver && <Line type="monotone" dataKey="cmpSpeed" stroke={teamColor(compareDriverObj)} strokeWidth={1.5} dot={false} strokeDasharray="4 2" name={compareDriverObj?.name_acronym ?? 'Compare'} />}
              </ComposedChart>
            </ResponsiveContainer>
          </Card>

          {/* Throttle & Brake */}
          <Card title="Throttle & Brake (%)">
            <ResponsiveContainer width="100%" height={180}>
              <ComposedChart data={telemetryData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <XAxis dataKey="t" stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 10 }}
                  tickFormatter={(v) => `${v.toFixed(0)}s`} />
                <YAxis stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 10 }} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 6, fontSize: 11 }}
                  labelFormatter={(v) => `${Number(v).toFixed(1)}s`}
                />
                <Line type="monotone" dataKey="throttle" stroke="#22c55e" strokeWidth={1.5} dot={false} name="Throttle" />
                <Bar dataKey="brake" fill="#ef4444" opacity={0.7} name="Brake" barSize={1} />
                {compareDriver && <Line type="monotone" dataKey="cmpThrottle" stroke="#86efac" strokeWidth={1} dot={false} strokeDasharray="4 2" name={`${compareDriverObj?.name_acronym} Throttle`} />}
              </ComposedChart>
            </ResponsiveContainer>
          </Card>

          {/* Gear */}
          <Card title="Gear">
            <ResponsiveContainer width="100%" height={150}>
              <ComposedChart data={telemetryData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <XAxis dataKey="t" stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 10 }}
                  tickFormatter={(v) => `${v.toFixed(0)}s`} />
                <YAxis stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 10 }} domain={[0, 8]} ticks={[1, 2, 3, 4, 5, 6, 7, 8]} />
                <Tooltip
                  contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 6, fontSize: 11 }}
                  labelFormatter={(v) => `${Number(v).toFixed(1)}s`}
                />
                <Line type="stepAfter" dataKey="gear" stroke={teamColor(primaryDriver)} strokeWidth={2} dot={false} name="Gear" />
                {compareDriver && <Line type="stepAfter" dataKey="cmpGear" stroke={teamColor(compareDriverObj)} strokeWidth={1.5} dot={false} strokeDasharray="4 2" name={`${compareDriverObj?.name_acronym} Gear`} />}
                {[2, 4, 6, 8].map((g) => (
                  <ReferenceLine key={g} y={g} stroke="#2a2a2a" strokeDasharray="2 4" />
                ))}
              </ComposedChart>
            </ResponsiveContainer>
          </Card>

          {/* DRS */}
          <Card title="DRS Active">
            <ResponsiveContainer width="100%" height={80}>
              <ComposedChart data={telemetryData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <XAxis dataKey="t" stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 10 }}
                  tickFormatter={(v) => `${v.toFixed(0)}s`} />
                <YAxis stroke="#6b7280" tick={false} domain={[0, 1]} />
                <Bar dataKey="drs" fill="#a78bfa" name="DRS" barSize={2} />
              </ComposedChart>
            </ResponsiveContainer>
          </Card>
        </>
      )}
    </div>
  )
}
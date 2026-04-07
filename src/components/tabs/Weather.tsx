import { useMemo } from 'react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  Legend, CartesianGrid, AreaChart, Area
} from 'recharts'
import { useWeather } from '../../hooks/useOpenF1'
import { Card } from '../ui/Card'
import { LoadingSpinner } from '../ui/LoadingSpinner'
import { EmptyState } from '../ui/EmptyState'
import { Thermometer, Wind, Droplets, CloudRain } from 'lucide-react'

function WindDirectionLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return dirs[Math.round(deg / 45) % 8]
}

interface WeatherProps {
  sessionKey: number
}

export function Weather({ sessionKey }: WeatherProps) {
  const { data: weather, isLoading } = useWeather(sessionKey)

  const chartData = useMemo(() => {
    if (!weather) return []
    const sessionStart = weather[0] ? new Date(weather[0].date).getTime() : 0
    return weather.map((w) => ({
      t: ((new Date(w.date).getTime() - sessionStart) / 60000).toFixed(0),
      airTemp: w.air_temperature,
      trackTemp: w.track_temperature,
      humidity: w.humidity,
      windSpeed: w.wind_speed,
      rainfall: w.rainfall,
      pressure: w.pressure,
    }))
  }, [weather])

  const latest = weather?.[weather.length - 1]
  const hasRain = weather?.some((w) => w.rainfall > 0)

  if (isLoading) return <LoadingSpinner message="Loading weather data..." />
  if (!weather?.length) return <EmptyState title="No weather data available" icon={<CloudRain />} />

  return (
    <div className="space-y-6">
      {/* Current conditions */}
      {latest && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <div className="flex items-start gap-3">
              <Thermometer className="text-orange-400 mt-0.5 flex-shrink-0" size={20} />
              <div>
                <p className="text-f1-muted text-xs uppercase tracking-wider">Air Temperature</p>
                <p className="text-2xl font-bold text-white mt-1">{latest.air_temperature.toFixed(1)}<span className="text-sm font-normal text-f1-muted ml-1">°C</span></p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-start gap-3">
              <Thermometer className="text-red-500 mt-0.5 flex-shrink-0" size={20} />
              <div>
                <p className="text-f1-muted text-xs uppercase tracking-wider">Track Temperature</p>
                <p className="text-2xl font-bold text-white mt-1">{latest.track_temperature.toFixed(1)}<span className="text-sm font-normal text-f1-muted ml-1">°C</span></p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-start gap-3">
              <Wind className="text-blue-400 mt-0.5 flex-shrink-0" size={20} />
              <div>
                <p className="text-f1-muted text-xs uppercase tracking-wider">Wind</p>
                <p className="text-2xl font-bold text-white mt-1">{latest.wind_speed.toFixed(1)}<span className="text-sm font-normal text-f1-muted ml-1">m/s</span></p>
                <p className="text-f1-muted text-xs mt-0.5">{WindDirectionLabel(latest.wind_direction)} ({latest.wind_direction}°)</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-start gap-3">
              <Droplets className="text-cyan-400 mt-0.5 flex-shrink-0" size={20} />
              <div>
                <p className="text-f1-muted text-xs uppercase tracking-wider">Humidity</p>
                <p className="text-2xl font-bold text-white mt-1">{latest.humidity.toFixed(0)}<span className="text-sm font-normal text-f1-muted ml-1">%</span></p>
                {hasRain && <p className="text-blue-400 text-xs mt-0.5 font-semibold">Rain detected</p>}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Temperature chart */}
      <Card title="Temperature Over Session (min)">
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
            <CartesianGrid stroke="#2a2a2a" strokeDasharray="3 3" />
            <XAxis dataKey="t" stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 11 }}
              label={{ value: 'Session Time (min)', position: 'insideBottom', offset: -2, fill: '#6b7280', fontSize: 11 }} />
            <YAxis stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 11 }}
              label={{ value: '°C', angle: -90, position: 'insideLeft', fill: '#6b7280', fontSize: 11 }} />
            <Tooltip
              contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 6 }}
              labelFormatter={(v) => `${v} min`}
              formatter={(v: number, name: string) => [`${v.toFixed(1)}°C`, name === 'airTemp' ? 'Air' : 'Track']}
            />
            <Legend wrapperStyle={{ fontSize: 12 }}
              formatter={(v) => <span style={{ color: '#9ca3af' }}>{v === 'airTemp' ? 'Air Temp' : 'Track Temp'}</span>}
            />
            <Line type="monotone" dataKey="airTemp" stroke="#f97316" strokeWidth={2} dot={false} name="airTemp" />
            <Line type="monotone" dataKey="trackTemp" stroke="#ef4444" strokeWidth={2} dot={false} name="trackTemp" />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Wind speed */}
      <Card title="Wind Speed (m/s)">
        <ResponsiveContainer width="100%" height={160}>
          <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
            <CartesianGrid stroke="#2a2a2a" strokeDasharray="3 3" />
            <XAxis dataKey="t" stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 11 }} />
            <YAxis stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 11 }} />
            <Tooltip
              contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 6 }}
              labelFormatter={(v) => `${v} min`}
              formatter={(v: number) => [`${v.toFixed(1)} m/s`, 'Wind Speed']}
            />
            <Area type="monotone" dataKey="windSpeed" stroke="#60a5fa" fill="#60a5fa20" strokeWidth={2} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      {/* Humidity */}
      <Card title="Humidity (%)">
        <ResponsiveContainer width="100%" height={160}>
          <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
            <CartesianGrid stroke="#2a2a2a" strokeDasharray="3 3" />
            <XAxis dataKey="t" stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 11 }} />
            <YAxis stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 11 }} domain={[0, 100]} />
            <Tooltip
              contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 6 }}
              labelFormatter={(v) => `${v} min`}
              formatter={(v: number) => [`${v.toFixed(0)}%`, 'Humidity']}
            />
            <Area type="monotone" dataKey="humidity" stroke="#22d3ee" fill="#22d3ee20" strokeWidth={2} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      {/* Rainfall */}
      {hasRain && (
        <Card title="Rainfall">
          <ResponsiveContainer width="100%" height={120}>
            <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
              <CartesianGrid stroke="#2a2a2a" strokeDasharray="3 3" />
              <XAxis dataKey="t" stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 11 }} />
              <YAxis stroke="#6b7280" tick={{ fill: '#6b7280', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 6 }}
                formatter={(v: number) => [`${v}`, 'Rainfall']}
              />
              <Area type="monotone" dataKey="rainfall" stroke="#0067ff" fill="#0067ff30" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Data table */}
      <Card title="Weather Log">
        <div className="overflow-x-auto max-h-64 overflow-y-auto">
          <table className="w-full text-xs font-mono">
            <thead className="sticky top-0 bg-f1-card">
              <tr className="text-f1-muted uppercase tracking-wider border-b border-f1-border">
                <th className="text-left py-2 pr-4">Time</th>
                <th className="text-right py-2 pr-4">Air °C</th>
                <th className="text-right py-2 pr-4">Track °C</th>
                <th className="text-right py-2 pr-4">Humidity %</th>
                <th className="text-right py-2 pr-4">Wind m/s</th>
                <th className="text-right py-2">Rain</th>
              </tr>
            </thead>
            <tbody>
              {weather.map((w, i) => (
                <tr key={i} className="border-b border-f1-border/30 hover:bg-white/5">
                  <td className="py-1.5 pr-4 text-f1-muted">
                    {new Date(w.date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                  <td className="py-1.5 pr-4 text-right text-orange-300">{w.air_temperature.toFixed(1)}</td>
                  <td className="py-1.5 pr-4 text-right text-red-400">{w.track_temperature.toFixed(1)}</td>
                  <td className="py-1.5 pr-4 text-right text-cyan-400">{w.humidity.toFixed(0)}</td>
                  <td className="py-1.5 pr-4 text-right text-blue-400">{w.wind_speed.toFixed(1)}</td>
                  <td className="py-1.5 text-right">
                    {w.rainfall > 0 ? <span className="text-blue-400">●</span> : <span className="text-f1-border">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
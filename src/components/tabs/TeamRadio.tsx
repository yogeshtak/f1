import { useState, useRef } from 'react'
import { useTeamRadio, useDrivers } from '../../hooks/useOpenF1'
import { Card } from '../ui/Card'
import { LoadingSpinner } from '../ui/LoadingSpinner'
import { EmptyState } from '../ui/EmptyState'
import { Play, Pause, Radio } from 'lucide-react'
import type { Driver } from '../../types'

function teamColor(driver: Driver | undefined): string {
  return driver?.team_colour ? `#${driver.team_colour}` : '#6b7280'
}

function AudioPlayer({ url, label }: { url: string; label: string }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState(false)

  const toggle = () => {
    if (!audioRef.current) return
    if (playing) {
      audioRef.current.pause()
      setPlaying(false)
    } else {
      audioRef.current.play().catch(() => setError(true))
      setPlaying(true)
    }
  }

  return (
    <div className="flex items-center gap-3">
      <audio
        ref={audioRef}
        src={url}
        onEnded={() => setPlaying(false)}
        onError={() => setError(true)}
        preload="none"
      />
      <button
        onClick={toggle}
        disabled={error}
        className="w-8 h-8 rounded-full bg-f1-red hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center flex-shrink-0 transition-colors"
        title={error ? 'Audio unavailable' : playing ? 'Pause' : 'Play'}
      >
        {playing ? <Pause size={14} className="text-white" /> : <Play size={14} className="text-white ml-0.5" />}
      </button>
      <span className="text-xs text-f1-muted truncate flex-1">{label}</span>
    </div>
  )
}

interface TeamRadioProps {
  sessionKey: number
}

export function TeamRadio({ sessionKey }: TeamRadioProps) {
  const { data: drivers, isLoading: loadingDrivers } = useDrivers(sessionKey)
  const [selectedDriver, setSelectedDriver] = useState<number | null>(null)

  const { data: radio, isLoading: loadingRadio } = useTeamRadio(sessionKey, selectedDriver ?? undefined)

  const driverMap = Object.fromEntries((drivers ?? []).map((d) => [d.driver_number, d]))
  const isLoading = loadingDrivers || loadingRadio

  const sortedRadio = radio ? [...radio].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()) : []

  // Group by driver for the "all drivers" view
  const radioByDriver = sortedRadio.reduce((acc, msg) => {
    if (!acc[msg.driver_number]) acc[msg.driver_number] = []
    acc[msg.driver_number].push(msg)
    return acc
  }, {} as Record<number, typeof sortedRadio>)

  if (loadingDrivers) return <LoadingSpinner message="Loading team radio..." />

  return (
    <div className="space-y-6">
      {/* Driver filter */}
      <Card title="Filter by Driver">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedDriver(null)}
            className={`px-3 py-1.5 rounded border text-sm font-mono transition-all ${selectedDriver === null ? 'border-f1-red bg-f1-red/20 text-white' : 'border-f1-border text-f1-muted hover:text-white'}`}
          >
            All Drivers
          </button>
          {drivers?.map((d) => (
            <button
              key={d.driver_number}
              onClick={() => setSelectedDriver(d.driver_number)}
              className="px-3 py-1.5 rounded border text-sm font-mono transition-all"
              style={{
                borderColor: selectedDriver === d.driver_number ? `#${d.team_colour}` : '#2a2a2a',
                backgroundColor: selectedDriver === d.driver_number ? `#${d.team_colour}25` : 'transparent',
                color: selectedDriver === d.driver_number ? 'white' : '#9ca3af',
              }}
            >
              {d.name_acronym}
            </button>
          ))}
        </div>
      </Card>

      {isLoading && <LoadingSpinner message="Loading radio messages..." />}

      {!isLoading && sortedRadio.length === 0 && (
        <EmptyState
          icon={<Radio size={40} />}
          title="No radio messages"
          description="Team radio may not be available for this session"
        />
      )}

      {!isLoading && sortedRadio.length > 0 && (
        <>
          <div className="text-f1-muted text-sm">
            {sortedRadio.length} radio message{sortedRadio.length !== 1 ? 's' : ''}
          </div>

          {selectedDriver === null ? (
            // Group by driver
            <div className="space-y-4">
              {Object.entries(radioByDriver)
                .sort(([a], [b]) => Number(a) - Number(b))
                .map(([driverNumStr, messages]) => {
                  const dn = Number(driverNumStr)
                  const driver = driverMap[dn]
                  return (
                    <Card
                      key={dn}
                      title={`${driver?.name_acronym ?? `#${dn}`} — ${driver?.team_name ?? ''}`}
                    >
                      <div className="space-y-3">
                        {messages.map((msg, i) => (
                          <div key={i} className="flex items-center gap-4 group">
                            <div className="w-1 h-8 rounded-full flex-shrink-0" style={{ backgroundColor: teamColor(driver) }} />
                            <div className="text-xs text-f1-muted w-20 flex-shrink-0 font-mono">
                              {new Date(msg.date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </div>
                            <div className="flex-1">
                              <AudioPlayer
                                url={msg.recording_url}
                                label={`Message at ${new Date(msg.date).toLocaleTimeString()}`}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </Card>
                  )
                })}
            </div>
          ) : (
            // Single driver view, chronological
            <Card title={`${driverMap[selectedDriver]?.full_name ?? `Driver #${selectedDriver}`}`}>
              <div className="space-y-3">
                {sortedRadio.map((msg, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="w-1 h-8 rounded-full flex-shrink-0" style={{ backgroundColor: teamColor(driverMap[selectedDriver]) }} />
                    <div className="text-xs text-f1-muted w-20 flex-shrink-0 font-mono">
                      {new Date(msg.date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </div>
                    <div className="flex-1">
                      <AudioPlayer
                        url={msg.recording_url}
                        label={`Message ${i + 1}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
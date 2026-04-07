import { useState, useEffect } from 'react'
import { useMeetings, useSessions } from './hooks/useOpenF1'
import { Header } from './components/Layout/Header'
import { SessionFilters } from './components/Filters/SessionFilters'
import { RaceOverview } from './components/tabs/RaceOverview'
import { DriverStats } from './components/tabs/DriverStats'
import { Telemetry } from './components/tabs/Telemetry'
import { PitStrategy } from './components/tabs/PitStrategy'
import { Weather } from './components/tabs/Weather'
import { TeamRadio } from './components/tabs/TeamRadio'
import { RaceControl } from './components/tabs/RaceControl'
import { clsx } from 'clsx'
import { Flag, User, Activity, GitBranch, CloudSun, Radio, AlertCircle } from 'lucide-react'

const TABS = [
  { id: 'overview', label: 'Race Overview', icon: Flag },
  { id: 'drivers', label: 'Driver Stats', icon: User },
  { id: 'telemetry', label: 'Telemetry', icon: Activity },
  { id: 'strategy', label: 'Pit Strategy', icon: GitBranch },
  { id: 'weather', label: 'Weather', icon: CloudSun },
  { id: 'radio', label: 'Team Radio', icon: Radio },
  { id: 'racecontrol', label: 'Race Control', icon: AlertCircle },
] as const

type TabId = typeof TABS[number]['id']

const CURRENT_YEAR = new Date().getFullYear()

export default function App() {
  const [year, setYear] = useState(CURRENT_YEAR)
  const [meetingKey, setMeetingKey] = useState<number | null>(null)
  const [sessionKey, setSessionKey] = useState<number | null>(null)
  const [activeTab, setActiveTab] = useState<TabId>('overview')

  const { data: meetings } = useMeetings(year)
  const { data: sessions } = useSessions(meetingKey)

  // Auto-select latest meeting when year changes or meetings load
  useEffect(() => {
    if (!meetings?.length) return
    const sorted = [...meetings].sort(
      (a, b) => new Date(b.date_start).getTime() - new Date(a.date_start).getTime()
    )
    // Find the most recent past meeting
    const now = Date.now()
    const past = sorted.filter((m) => new Date(m.date_start).getTime() <= now)
    const toSelect = past[0] ?? sorted[sorted.length - 1]
    if (toSelect) setMeetingKey(toSelect.meeting_key)
  }, [meetings])

  // Auto-select Race session when sessions load
  useEffect(() => {
    if (!sessions?.length) return
    const race = sessions.find((s) => s.session_name === 'Race')
    const anySession = sessions[sessions.length - 1]
    setSessionKey((race ?? anySession)?.session_key ?? null)
  }, [sessions])

  const handleYearChange = (y: number) => {
    setYear(y)
    setMeetingKey(null)
    setSessionKey(null)
  }

  const handleMeetingChange = (key: number) => {
    setMeetingKey(key)
    setSessionKey(null)
  }

  return (
    <div className="min-h-screen bg-f1-dark text-white">
      <Header />
      <SessionFilters
        year={year}
        meetingKey={meetingKey}
        sessionKey={sessionKey}
        onYearChange={handleYearChange}
        onMeetingChange={handleMeetingChange}
        onSessionChange={setSessionKey}
      />

      {/* Tabs */}
      <div className="bg-f1-card border-b border-f1-border sticky top-[57px] z-40">
        <div className="max-w-screen-2xl mx-auto px-4">
          <div className="flex overflow-x-auto scrollbar-none gap-0">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={clsx(
                  'flex items-center gap-2 px-4 py-3.5 text-sm font-medium whitespace-nowrap border-b-2 transition-all',
                  activeTab === id
                    ? 'border-f1-red text-white'
                    : 'border-transparent text-f1-muted hover:text-white hover:border-f1-border'
                )}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="max-w-screen-2xl mx-auto px-4 py-6">
        {!sessionKey ? (
          <div className="flex flex-col items-center justify-center py-32 gap-4">
            <div className="w-16 h-16 bg-f1-red/10 rounded-full flex items-center justify-center">
              <Flag className="text-f1-red" size={32} />
            </div>
            <h2 className="text-xl font-bold text-white">Select a Session</h2>
            <p className="text-f1-muted text-sm max-w-xs text-center">
              Choose a season, Grand Prix, and session from the filters above to load F1 data.
            </p>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && <RaceOverview sessionKey={sessionKey} />}
            {activeTab === 'drivers' && <DriverStats sessionKey={sessionKey} />}
            {activeTab === 'telemetry' && <Telemetry sessionKey={sessionKey} />}
            {activeTab === 'strategy' && <PitStrategy sessionKey={sessionKey} />}
            {activeTab === 'weather' && <Weather sessionKey={sessionKey} />}
            {activeTab === 'radio' && <TeamRadio sessionKey={sessionKey} />}
            {activeTab === 'racecontrol' && <RaceControl sessionKey={sessionKey} />}
          </>
        )}
      </main>
    </div>
  )
}
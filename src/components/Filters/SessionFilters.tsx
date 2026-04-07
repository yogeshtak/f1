import { useMeetings, useSessions } from '../../hooks/useOpenF1'
import { Select } from '../ui/Select'
import { InlineSpinner } from '../ui/LoadingSpinner'
import type { Session } from '../../types'

const CURRENT_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: CURRENT_YEAR - 2022 }, (_, i) => CURRENT_YEAR - i)

interface SessionFiltersProps {
  year: number
  meetingKey: number | null
  sessionKey: number | null
  onYearChange: (year: number) => void
  onMeetingChange: (key: number) => void
  onSessionChange: (key: number) => void
}

const SESSION_TYPE_ORDER = ['Practice 1', 'Practice 2', 'Practice 3', 'Sprint Qualifying', 'Sprint', 'Qualifying', 'Race']

function sortSessions(sessions: Session[]) {
  return [...sessions].sort((a, b) => {
    const ai = SESSION_TYPE_ORDER.indexOf(a.session_name)
    const bi = SESSION_TYPE_ORDER.indexOf(b.session_name)
    if (ai === -1 && bi === -1) return a.session_name.localeCompare(b.session_name)
    if (ai === -1) return 1
    if (bi === -1) return -1
    return ai - bi
  })
}

export function SessionFilters({
  year, meetingKey, sessionKey,
  onYearChange, onMeetingChange, onSessionChange,
}: SessionFiltersProps) {
  const { data: meetings, isLoading: loadingMeetings } = useMeetings(year)
  const { data: sessions, isLoading: loadingSessions } = useSessions(meetingKey)

  const sortedSessions = sessions ? sortSessions(sessions) : []

  return (
    <div className="bg-f1-card border-b border-f1-border">
      <div className="max-w-screen-2xl mx-auto px-4 py-4 flex flex-wrap items-end gap-4">
        <Select
          label="Season"
          value={year}
          onChange={(v) => onYearChange(Number(v))}
          options={YEARS.map((y) => ({ label: String(y), value: y }))}
        />

        <div className="flex flex-col gap-1">
          <label className="text-xs text-f1-muted uppercase tracking-wider font-medium">Grand Prix</label>
          <div className="flex items-center gap-2">
            {loadingMeetings && <InlineSpinner />}
            <select
              value={meetingKey ?? ''}
              onChange={(e) => onMeetingChange(Number(e.target.value))}
              disabled={loadingMeetings || !meetings?.length}
              className="bg-f1-card border border-f1-border text-white text-sm rounded px-3 py-2 focus:outline-none focus:border-f1-red disabled:opacity-40 disabled:cursor-not-allowed appearance-none cursor-pointer min-w-[200px]"
            >
              <option value="">Select Grand Prix</option>
              {meetings?.map((m) => (
                <option key={m.meeting_key} value={m.meeting_key}>
                  {m.country_name} — {m.meeting_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs text-f1-muted uppercase tracking-wider font-medium">Session</label>
          <div className="flex items-center gap-2">
            {loadingSessions && <InlineSpinner />}
            <select
              value={sessionKey ?? ''}
              onChange={(e) => onSessionChange(Number(e.target.value))}
              disabled={loadingSessions || !sortedSessions.length}
              className="bg-f1-card border border-f1-border text-white text-sm rounded px-3 py-2 focus:outline-none focus:border-f1-red disabled:opacity-40 disabled:cursor-not-allowed appearance-none cursor-pointer min-w-[160px]"
            >
              <option value="">Select Session</option>
              {sortedSessions.map((s) => (
                <option key={s.session_key} value={s.session_key}>
                  {s.session_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {sessions && sessionKey && (
          <div className="ml-auto text-right">
            {(() => {
              const s = sessions.find((s) => s.session_key === sessionKey)
              if (!s) return null
              return (
                <div>
                  <p className="text-white text-sm font-semibold">{s.circuit_short_name}</p>
                  <p className="text-f1-muted text-xs">
                    {new Date(s.date_start).toLocaleDateString('en-GB', {
                      day: 'numeric', month: 'short', year: 'numeric'
                    })}
                  </p>
                </div>
              )
            })()}
          </div>
        )}
      </div>
    </div>
  )
}
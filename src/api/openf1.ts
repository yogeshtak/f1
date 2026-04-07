import type {
  Meeting, Session, Driver, Lap, Position, CarData,
  Pit, Stint, Weather, TeamRadio, RaceControl, Interval
} from '../types'

const BASE_URL = 'https://api.openf1.org/v1'

async function fetchAPI<T>(endpoint: string, params: Record<string, string | number> = {}): Promise<T[]> {
  const url = new URL(`${BASE_URL}/${endpoint}`)
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.append(key, String(value))
  })
  const res = await fetch(url.toString())
  if (!res.ok) throw new Error(`OpenF1 API error: ${res.status} ${res.statusText}`)
  return res.json()
}

export const openf1 = {
  getMeetings: (year: number) =>
    fetchAPI<Meeting>('meetings', { year }),

  getSessions: (meetingKey: number) =>
    fetchAPI<Session>('sessions', { meeting_key: meetingKey }),

  getDrivers: (sessionKey: number) =>
    fetchAPI<Driver>('drivers', { session_key: sessionKey }),

  getLaps: (sessionKey: number, driverNumber?: number) => {
    const params: Record<string, string | number> = { session_key: sessionKey }
    if (driverNumber) params.driver_number = driverNumber
    return fetchAPI<Lap>('laps', params)
  },

  getPositions: (sessionKey: number) =>
    fetchAPI<Position>('position', { session_key: sessionKey }),

  getCarData: (sessionKey: number, driverNumber: number, lapStart?: string, lapEnd?: string) => {
    const params: Record<string, string | number> = {
      session_key: sessionKey,
      driver_number: driverNumber,
    }
    if (lapStart) params['date>'] = lapStart
    if (lapEnd) params['date<'] = lapEnd
    return fetchAPI<CarData>('car_data', params)
  },

  getPits: (sessionKey: number) =>
    fetchAPI<Pit>('pit', { session_key: sessionKey }),

  getStints: (sessionKey: number) =>
    fetchAPI<Stint>('stints', { session_key: sessionKey }),

  getWeather: (sessionKey: number) =>
    fetchAPI<Weather>('weather', { session_key: sessionKey }),

  getTeamRadio: (sessionKey: number, driverNumber?: number) => {
    const params: Record<string, string | number> = { session_key: sessionKey }
    if (driverNumber) params.driver_number = driverNumber
    return fetchAPI<TeamRadio>('team_radio', params)
  },

  getRaceControl: (sessionKey: number) =>
    fetchAPI<RaceControl>('race_control', { session_key: sessionKey }),

  getIntervals: (sessionKey: number) =>
    fetchAPI<Interval>('intervals', { session_key: sessionKey }),
}
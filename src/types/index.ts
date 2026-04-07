export interface Meeting {
  meeting_key: number
  meeting_name: string
  meeting_official_name: string
  circuit_short_name: string
  circuit_key: number
  country_name: string
  country_code: string
  country_key: number
  date_start: string
  year: number
  gmt_offset: string
  location: string
}

export interface Session {
  session_key: number
  session_name: string
  session_type: 'Practice' | 'Qualifying' | 'Race' | 'Sprint' | 'Sprint Qualifying'
  date_start: string
  date_end: string
  circuit_short_name: string
  country_name: string
  country_code: string
  year: number
  meeting_key: number
  gmt_offset: string
  location: string
}

export interface Driver {
  driver_number: number
  broadcast_name: string
  full_name: string
  name_acronym: string
  team_name: string
  team_colour: string
  first_name: string
  last_name: string
  headshot_url: string | null
  country_code: string
  session_key: number
  meeting_key: number
}

export interface Lap {
  session_key: number
  meeting_key: number
  driver_number: number
  lap_number: number
  lap_duration: number | null
  duration_sector_1: number | null
  duration_sector_2: number | null
  duration_sector_3: number | null
  i1_speed: number | null
  i2_speed: number | null
  st_speed: number | null
  date_start: string
  is_pit_out_lap: boolean
  segments_sector_1: number[] | null
  segments_sector_2: number[] | null
  segments_sector_3: number[] | null
}

export interface Position {
  session_key: number
  meeting_key: number
  driver_number: number
  date: string
  position: number
}

export interface CarData {
  session_key: number
  meeting_key: number
  driver_number: number
  date: string
  throttle: number
  brake: number
  drs: number
  n_gear: number
  rpm: number
  speed: number
}

export interface Pit {
  session_key: number
  meeting_key: number
  driver_number: number
  date: string
  lap_number: number
  pit_duration: number | null
  lane_duration: number | null
}

export interface Stint {
  session_key: number
  meeting_key: number
  driver_number: number
  stint_number: number
  lap_start: number
  lap_end: number
  compound: 'SOFT' | 'MEDIUM' | 'HARD' | 'INTERMEDIATE' | 'WET' | 'UNKNOWN'
  tyre_age_at_start: number
}

export interface Weather {
  session_key: number
  meeting_key: number
  date: string
  air_temperature: number
  track_temperature: number
  humidity: number
  pressure: number
  rainfall: number
  wind_direction: number
  wind_speed: number
}

export interface TeamRadio {
  session_key: number
  meeting_key: number
  driver_number: number
  date: string
  recording_url: string
}

export interface RaceControl {
  session_key: number
  meeting_key: number
  date: string
  category: string
  flag: string | null
  message: string
  sector: number | null
  lap_number: number | null
  driver_number: number | null
  scope: string | null
}

export interface Interval {
  session_key: number
  meeting_key: number
  driver_number: number
  date: string
  gap_to_leader: number | null
  interval: number | null
}
import { useQuery } from '@tanstack/react-query'
import { openf1 } from '../api/openf1'

export function useMeetings(year: number) {
  return useQuery({
    queryKey: ['meetings', year],
    queryFn: () => openf1.getMeetings(year),
    enabled: !!year,
  })
}

export function useSessions(meetingKey: number | null) {
  return useQuery({
    queryKey: ['sessions', meetingKey],
    queryFn: () => openf1.getSessions(meetingKey!),
    enabled: !!meetingKey,
  })
}

export function useDrivers(sessionKey: number | null) {
  return useQuery({
    queryKey: ['drivers', sessionKey],
    queryFn: () => openf1.getDrivers(sessionKey!),
    enabled: !!sessionKey,
  })
}

export function useLaps(sessionKey: number | null, driverNumber?: number) {
  return useQuery({
    queryKey: ['laps', sessionKey, driverNumber],
    queryFn: () => openf1.getLaps(sessionKey!, driverNumber),
    enabled: !!sessionKey,
  })
}

export function usePositions(sessionKey: number | null) {
  return useQuery({
    queryKey: ['positions', sessionKey],
    queryFn: () => openf1.getPositions(sessionKey!),
    enabled: !!sessionKey,
  })
}

export function useCarData(sessionKey: number | null, driverNumber: number | null, lapStart?: string, lapEnd?: string) {
  return useQuery({
    queryKey: ['car_data', sessionKey, driverNumber, lapStart, lapEnd],
    queryFn: () => openf1.getCarData(sessionKey!, driverNumber!, lapStart, lapEnd),
    enabled: !!sessionKey && !!driverNumber,
  })
}

export function usePits(sessionKey: number | null) {
  return useQuery({
    queryKey: ['pits', sessionKey],
    queryFn: () => openf1.getPits(sessionKey!),
    enabled: !!sessionKey,
  })
}

export function useStints(sessionKey: number | null) {
  return useQuery({
    queryKey: ['stints', sessionKey],
    queryFn: () => openf1.getStints(sessionKey!),
    enabled: !!sessionKey,
  })
}

export function useWeather(sessionKey: number | null) {
  return useQuery({
    queryKey: ['weather', sessionKey],
    queryFn: () => openf1.getWeather(sessionKey!),
    enabled: !!sessionKey,
  })
}

export function useTeamRadio(sessionKey: number | null, driverNumber?: number) {
  return useQuery({
    queryKey: ['team_radio', sessionKey, driverNumber],
    queryFn: () => openf1.getTeamRadio(sessionKey!, driverNumber),
    enabled: !!sessionKey,
  })
}

export function useRaceControl(sessionKey: number | null) {
  return useQuery({
    queryKey: ['race_control', sessionKey],
    queryFn: () => openf1.getRaceControl(sessionKey!),
    enabled: !!sessionKey,
  })
}

export function useIntervals(sessionKey: number | null) {
  return useQuery({
    queryKey: ['intervals', sessionKey],
    queryFn: () => openf1.getIntervals(sessionKey!),
    enabled: !!sessionKey,
  })
}
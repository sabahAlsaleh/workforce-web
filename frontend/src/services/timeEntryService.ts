import type { TimeEntry, TimeEntryInput } from '../types/timeEntry'
import { apiRequest } from './apiClient'
export const timeApiUrl = (import.meta.env.VITE_TIME_API_URL ?? '').trim()
export const timeEntryService = {
  list: () => apiRequest<TimeEntry[]>(timeApiUrl, '/time-entries'),
  create: (input: TimeEntryInput) => apiRequest<TimeEntry>(timeApiUrl, '/time-entries', 'POST', input),
  update: (id: string, input: TimeEntryInput) => apiRequest<TimeEntry>(timeApiUrl, '/time-entries/' + encodeURIComponent(id), 'PUT', input),
  remove: (id: string) => apiRequest<void>(timeApiUrl, '/time-entries/' + encodeURIComponent(id), 'DELETE'),
}

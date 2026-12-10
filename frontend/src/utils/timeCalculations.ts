function clockMinutes(value: string): number {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new Error('Ange en giltig start- och sluttid.')
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}
export function calculateWorkedMinutes(start: string, end: string, breakMinutes: number): number {
  // Clock times share one work date, so subtract minutes without wrapping at midnight.
  const shift = clockMinutes(end) - clockMinutes(start)
  if (shift <= 0) throw new Error('Sluttiden måste vara senare än starttiden. Pass över midnatt stöds inte.')
  if (!Number.isInteger(breakMinutes) || breakMinutes < 0 || breakMinutes >= shift) {
    throw new Error('Rasten måste vara ett heltal från 0 och kortare än arbetspasset.')
  }
  return shift - breakMinutes
}
export function formatMinutes(minutes: number): string {
  return Math.floor(minutes / 60) + ' h ' + minutes % 60 + ' min'
}

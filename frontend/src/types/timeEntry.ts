export interface TimeEntryInput { employeeId: string; workDate: string; startTime: string; endTime: string; breakMinutes: number; description: string }
export interface TimeEntry extends TimeEntryInput { id: string }

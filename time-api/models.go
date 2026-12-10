package main

type TimeEntry struct {
	ID           string `json:"id"`
	EmployeeID   string `json:"employeeId"`
	WorkDate     string `json:"workDate"`
	StartTime    string `json:"startTime"`
	EndTime      string `json:"endTime"`
	BreakMinutes int    `json:"breakMinutes"`
	Description  string `json:"description"`
}

type TimeEntryInput struct {
	EmployeeID   string `json:"employeeId"`
	WorkDate     string `json:"workDate"`
	StartTime    string `json:"startTime"`
	EndTime      string `json:"endTime"`
	BreakMinutes int    `json:"breakMinutes"`
	Description  string `json:"description"`
}

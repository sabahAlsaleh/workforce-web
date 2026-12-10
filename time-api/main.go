package main

import (
	"database/sql"
	"encoding/json"
	"io"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

func main() {
	// Load local settings when present. Compose supplies environment variables.
	if err := godotenv.Load(); err != nil && !os.IsNotExist(err) {
		log.Fatal("Could not load .env file: ", err)
	}

	db, err := connectDB() // connectDB()	Anropar funktionen från database.go

	if err != nil {
		log.Fatal("Database connection failed: ", err)
	}

	defer db.Close()

	log.Println("Connected to MySQL successfully")

	mux := http.NewServeMux() // Create a new HTTP request multiplexer.
	mux.HandleFunc("GET /time-entries", getTimeEntries(db))
	mux.HandleFunc("POST /time-entries", createTimeEntry(db))
	mux.HandleFunc("PUT /time-entries/{id}", updateTimeEntry(db))
	mux.HandleFunc("DELETE /time-entries/{id}", deleteTimeEntry(db))

	log.Println("Time API running on http://127.0.0.1:8080")

	err = http.ListenAndServe(":8080", withCORS(mux))

	if err != nil {
		log.Fatal(err)
	}
}

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Add("Vary", "Origin")
		origin := r.Header.Get("Origin")
		if origin == "http://localhost:5173" || origin == "http://127.0.0.1:5173" {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			if r.Method == http.MethodOptions && r.Header.Get("Access-Control-Request-Method") != "" {
				w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
				w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Accept")
				w.WriteHeader(http.StatusNoContent)
				return
			}
		}
		next.ServeHTTP(w, r)
	})
}

func getTimeEntries(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {

		rows, err := db.QueryContext(
			r.Context(),
			`SELECT
                id,
                employee_id,
                DATE_FORMAT(work_date, '%Y-%m-%d'),
                TIME_FORMAT(start_time, '%H:%i'),
                TIME_FORMAT(end_time, '%H:%i'),
                break_minutes,
                description
            FROM time_entries
            ORDER BY work_date DESC, id DESC`,
		)

		if err != nil {
			http.Error(w, "Database error", http.StatusInternalServerError)
			return
		}

		defer rows.Close()

		timeEntries := []TimeEntry{}

		for rows.Next() {
			var entry TimeEntry
			var id int

			err := rows.Scan(
				&id,
				&entry.EmployeeID,
				&entry.WorkDate,
				&entry.StartTime,
				&entry.EndTime,
				&entry.BreakMinutes,
				&entry.Description,
			)

			if err != nil {
				http.Error(w, "Database error", http.StatusInternalServerError)
				return
			}

			entry.ID = strconv.Itoa(id)

			timeEntries = append(timeEntries, entry)
		}

		if err := rows.Err(); err != nil {
			http.Error(w, "Database error", http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")

		if err := json.NewEncoder(w).Encode(timeEntries); err != nil {
			log.Println("Failed to encode time entries:", err)
		}
	}
}

// POST
func createTimeEntry(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var entry TimeEntryInput

		// Decode the incoming JSON request.
		if err := json.NewDecoder(r.Body).Decode(&entry); err != nil {
			http.Error(w, "Invalid JSON", http.StatusBadRequest)
			return
		}

		if !validateTimeEntry(w, &entry, http.StatusConflict) {
			return
		}

		// Save the time entry using a parameterized SQL query.
		result, err := db.ExecContext(
			r.Context(),
			`INSERT INTO time_entries (
                employee_id,
                work_date,
                start_time,
                end_time,
                break_minutes,
                description
            ) VALUES (?, ?, ?, ?, ?, ?)`,
			entry.EmployeeID,
			entry.WorkDate,
			entry.StartTime,
			entry.EndTime,
			entry.BreakMinutes,
			entry.Description,
		)

		if err != nil {
			log.Println("Failed to save time entry:", err)
			http.Error(w, "Database error", http.StatusInternalServerError)
			return
		}

		id, err := result.LastInsertId()

		if err != nil {
			http.Error(w, "Could not retrieve time entry ID", http.StatusInternalServerError)
			return
		}

		createdEntry := TimeEntry{
			ID:           strconv.FormatInt(id, 10),
			EmployeeID:   entry.EmployeeID,
			WorkDate:     entry.WorkDate,
			StartTime:    entry.StartTime,
			EndTime:      entry.EndTime,
			BreakMinutes: entry.BreakMinutes,
			Description:  entry.Description,
		}

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusCreated)

		if err := json.NewEncoder(w).Encode(createdEntry); err != nil {
			log.Println("Failed to encode time entry:", err)
		}
	}
}

func updateTimeEntry(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
		if err != nil || id <= 0 {
			http.Error(w, "Invalid time entry ID", http.StatusBadRequest)
			return
		}

		var entry TimeEntryInput
		decoder := json.NewDecoder(r.Body)
		if err := decoder.Decode(&entry); err != nil {
			http.Error(w, "Invalid JSON", http.StatusBadRequest)
			return
		}
		if err := decoder.Decode(new(json.RawMessage)); err != io.EOF {
			http.Error(w, "Invalid JSON", http.StatusBadRequest)
			return
		}
		if !validateTimeEntry(w, &entry, http.StatusBadRequest) {
			return
		}

		result, err := db.ExecContext(r.Context(),
			`UPDATE time_entries
			SET employee_id = ?, work_date = ?, start_time = ?, end_time = ?,
			    break_minutes = ?, description = ?
			WHERE id = ?`,
			entry.EmployeeID, entry.WorkDate, entry.StartTime, entry.EndTime,
			entry.BreakMinutes, entry.Description, id,
		)
		if !timeEntryFound(w, result, err) {
			return
		}

		updatedEntry := TimeEntry{
			ID:           strconv.FormatInt(id, 10),
			EmployeeID:   entry.EmployeeID,
			WorkDate:     entry.WorkDate,
			StartTime:    entry.StartTime,
			EndTime:      entry.EndTime,
			BreakMinutes: entry.BreakMinutes,
			Description:  entry.Description,
		}
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		if err := json.NewEncoder(w).Encode(updatedEntry); err != nil {
			log.Println("Failed to encode time entry:", err)
		}
	}
}

func deleteTimeEntry(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
		if err != nil || id <= 0 {
			http.Error(w, "Invalid time entry ID", http.StatusBadRequest)
			return
		}

		result, err := db.ExecContext(r.Context(), "DELETE FROM time_entries WHERE id = ?", id)
		if !timeEntryFound(w, result, err) {
			return
		}
		w.WriteHeader(http.StatusNoContent)
	}
}

func timeEntryFound(w http.ResponseWriter, result sql.Result, err error) bool {
	if err == nil {
		var rows int64
		rows, err = result.RowsAffected()
		if err == nil {
			if rows == 0 {
				http.Error(w, "Time entry not found", http.StatusNotFound)
				return false
			}
			return true
		}
	}
	log.Println("Failed to change time entry:", err)
	http.Error(w, "Database error", http.StatusInternalServerError)
	return false
}

func validateTimeEntry(w http.ResponseWriter, entry *TimeEntryInput, inactiveStatus int) bool {
	entry.EmployeeID = strings.TrimSpace(entry.EmployeeID)
	entry.Description = strings.TrimSpace(entry.Description)

	// Validate required fields.
	if entry.EmployeeID == "" ||
		entry.WorkDate == "" ||
		entry.StartTime == "" ||
		entry.EndTime == "" ||
		entry.Description == "" {

		http.Error(w, "Required fields are missing", http.StatusBadRequest)
		return false
	}

	// Validate the work date.
	workDate, err := time.Parse("2006-01-02", entry.WorkDate)

	if err != nil || workDate.Format("2006-01-02") != entry.WorkDate {
		http.Error(w, "Invalid work date", http.StatusBadRequest)
		return false
	}

	// Validate the start and end times.
	startTime, startErr := time.Parse("15:04", entry.StartTime)
	endTime, endErr := time.Parse("15:04", entry.EndTime)

	if startErr != nil || endErr != nil {
		http.Error(w, "Invalid time format", http.StatusBadRequest)
		return false
	}

	if entry.StartTime != startTime.Format("15:04") ||
		entry.EndTime != endTime.Format("15:04") {

		http.Error(w, "Invalid time format", http.StatusBadRequest)
		return false
	}

	workedMinutes := int(endTime.Sub(startTime).Minutes())

	if workedMinutes <= 0 {
		http.Error(w, "End time must be after start time", http.StatusBadRequest)
		return false
	}

	if entry.BreakMinutes < 0 ||
		entry.BreakMinutes >= workedMinutes {

		http.Error(w, "Invalid break duration", http.StatusBadRequest)
		return false
	}

	// Check that the employee exists and is active.
	personnelURL := strings.TrimRight(
		os.Getenv("PERSONNEL_API_URL"),
		"/",
	)

	if personnelURL == "" {
		http.Error(w, "Personnel API is not configured", http.StatusBadGateway)
		return false
	}

	client := &http.Client{
		Timeout: 5 * time.Second,
	}

	response, err := client.Get(personnelURL + "/employees")

	if err != nil {
		http.Error(w, "Personnel API is unavailable", http.StatusBadGateway)
		return false
	}

	defer response.Body.Close()

	if response.StatusCode != http.StatusOK {
		http.Error(w, "Personnel API error", http.StatusBadGateway)
		return false
	}

	var employees []struct {
		ID     string `json:"id"`
		Active bool   `json:"active"`
	}

	if err := json.NewDecoder(response.Body).Decode(&employees); err != nil {
		http.Error(w, "Invalid Personnel API response", http.StatusBadGateway)
		return false
	}

	employeeExists := false
	employeeActive := false

	for _, employee := range employees {
		if employee.ID == entry.EmployeeID {
			employeeExists = true
			employeeActive = employee.Active
			break
		}
	}

	if !employeeExists {
		http.Error(w, "Employee not found", http.StatusBadRequest)
		return false
	}

	if !employeeActive {
		http.Error(w, "Employee is inactive", inactiveStatus)
		return false
	}

	return true
}

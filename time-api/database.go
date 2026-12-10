package main

import (
	"context"      // används för att kontrollera hur länge en operation får köras.
	"database/sql" // For interacting with the database
	"fmt"          // For formatted I/O
	"os"           // For reading environment variables
	"time"         // används för att ange en tidsgräns.

	_ "github.com/go-sql-driver/mysql" // MySQL driver for database/sql
)

func connectDB() (*sql.DB, error) {
	// Read database configuration from environment variables.
	user := os.Getenv("DB_USER")
	password := os.Getenv("DB_PASSWORD")
	host := os.Getenv("DB_HOST")
	port := os.Getenv("DB_PORT")
	dbName := os.Getenv("DB_NAME")

	// Build the MySQL Data Source Name (DSN).
	// Count matched rows in UPDATE so an unchanged entry still counts as found.
	dsn := fmt.Sprintf(
		"%s:%s@tcp(%s:%s)/%s?clientFoundRows=true",
		user,
		password,
		host,
		port,
		dbName,
	)

	db, err := sql.Open("mysql", dsn)

	if err != nil {
		return nil, err
	}

	// Limit the database connection check to 5 seconds.
	ctx, cancel := context.WithTimeout(
		context.Background(),
		5*time.Second,
	)
	defer cancel()

	// Verify that MySQL is reachable and credentials are valid.
	if err := db.PingContext(ctx); err != nil {
		db.Close()
		return nil, err
	}

	return db, nil
}

.DEFAULT_GOAL := help
SHELL := cmd.exe

.PHONY: help test build test-frontend build-frontend lint-frontend dev-frontend \
        test-python dev-python check-python test-go build-go dev-go up down logs ps

PYTHON = .\.venv\Scripts\python.exe

help:
	@echo make help            - Show available commands
	@echo make test            - Run frontend, Python, and Go tests
	@echo make build           - Build frontend and Go, and check Python syntax
	@echo make test-frontend   - Run frontend tests
	@echo make build-frontend  - Build the React application
	@echo make lint-frontend   - Run Oxlint
	@echo make dev-frontend    - Start the Vite development server
	@echo make test-python     - Run Personnel API tests with pytest
	@echo make dev-python      - Start FastAPI with Uvicorn
	@echo make check-python    - Check Personnel API syntax
	@echo make test-go         - Run Go tests
	@echo make build-go        - Compile the Time API into the Windows temp folder
	@echo make dev-go          - Start the Go Time API
	@echo make up              - Build and start Docker Compose services in the background
	@echo make down            - Stop Docker Compose services and keep volumes
	@echo make logs            - Show Docker Compose logs
	@echo make ps              - Show Docker Compose container status

test: test-frontend test-python test-go

build: build-frontend check-python build-go

test-frontend:
	npm --prefix frontend test

build-frontend:
	npm --prefix frontend run build

lint-frontend:
	npm --prefix frontend run lint

dev-frontend:
	npm --prefix frontend run dev

test-python:
	cd personnel-api && $(PYTHON) -m pytest

dev-python:
	cd personnel-api && $(PYTHON) -m uvicorn main:app --reload

check-python:
	cd personnel-api && $(PYTHON) -m py_compile main.py database.py models.py

test-go:
	go -C time-api test ./...

build-go:
	go -C time-api build -o "$(TEMP)/workforce-time-api.exe" ./...

dev-go:
	go -C time-api run .

up:
	docker compose up -d --build

down:
	docker compose down

logs:
	docker compose logs

ps:
	docker compose ps

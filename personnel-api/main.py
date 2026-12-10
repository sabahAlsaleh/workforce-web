from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware

from database import get_connection
from models import EmployeeInput

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type"],
)


@app.get("/")
def home():
    return {"message": "Workforce Personnel API"}


@app.get("/employees")
def get_employees():
    with get_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT id, first_name, last_name, email, phone, active
                FROM employees
                """
            )
            rows = cursor.fetchall()

    return [
        {
            "id": str(row[0]),
            "firstName": row[1],
            "lastName": row[2],
            "email": row[3],
            "phone": row[4],
            "active": row[5],
        }
        for row in rows
    ]


@app.post("/employees", status_code=201)
def create_employee(employee: EmployeeInput):
    # The connection context commits on success and rolls back on error.
    with get_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO employees (first_name, last_name, email, phone, active)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING id
                """,
                (
                    employee.firstName,
                    employee.lastName,
                    employee.email,
                    employee.phone,
                    employee.active,
                ),
            )
            employee_id = cursor.fetchone()[0]

    return {
        "id": str(employee_id),
        "firstName": employee.firstName,
        "lastName": employee.lastName,
        "email": employee.email,
        "phone": employee.phone,
        "active": employee.active,
    }


@app.put("/employees/{id}")
def update_employee(id: int, employee: EmployeeInput):
    with get_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                UPDATE employees
                SET first_name = %s,
                    last_name = %s,
                    email = %s,
                    phone = %s,
                    active = %s
                WHERE id = %s
                RETURNING id, first_name, last_name, email, phone, active
                """,
                (
                    employee.firstName,
                    employee.lastName,
                    employee.email,
                    employee.phone,
                    employee.active,
                    id,
                ),
            )
            # RETURNING gives us the saved row and detects missing IDs in one query.
            updated_employee = cursor.fetchone()

    if updated_employee is None:
        raise HTTPException(status_code=404, detail="Employee not found")

    return {
        "id": str(updated_employee[0]),
        "firstName": updated_employee[1],
        "lastName": updated_employee[2],
        "email": updated_employee[3],
        "phone": updated_employee[4],
        "active": updated_employee[5],
    }


@app.delete("/employees/{id}", status_code=204)
def delete_employee(id: str):
    # Parse the path value here so invalid IDs return 400 instead of FastAPI's 422.
    try:
        employee_id = int(id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid employee ID")

    # Keep IDs within the positive range of PostgreSQL's integer column.
    if (
        not id.isascii()
        or not id.isdecimal()
        or not 1 <= employee_id <= 2_147_483_647
    ):
        raise HTTPException(status_code=400, detail="Invalid employee ID")

    with get_connection() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                DELETE FROM employees
                WHERE id = %s
                """,
                (employee_id,),
            )
            if cursor.rowcount == 0:
                raise HTTPException(status_code=404, detail="Employee not found")

    return Response(status_code=204)

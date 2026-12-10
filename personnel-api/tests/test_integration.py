import os
from uuid import uuid4

import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg.conninfo import conninfo_to_dict

import main


@pytest.fixture
def employee_database(monkeypatch):
    database_url = os.getenv("PERSONNEL_TEST_DATABASE_URL")
    if not database_url:
        pytest.skip("Set PERSONNEL_TEST_DATABASE_URL to a separate test database.")

    try:
        database_name = conninfo_to_dict(database_url).get("dbname", "")
    except psycopg.ProgrammingError:
        pytest.fail("PERSONNEL_TEST_DATABASE_URL is not a valid PostgreSQL connection string.")

    app_database = os.getenv("DB_NAME") or os.getenv("PGDATABASE")
    if not database_name.endswith("_test") or database_name == app_database:
        pytest.fail("Use a separate database whose name ends in _test.")

    def connect_to_test_database():
        connection = psycopg.connect(database_url, connect_timeout=5)
        if connection.info.dbname != database_name:
            connection.close()
            pytest.fail("The connection did not open the configured test database.")
        return connection

    # Redirect the app's database calls so writes cannot use its normal connection.
    monkeypatch.setattr(main, "get_connection", connect_to_test_database)
    return connect_to_test_database


@pytest.fixture
def client(employee_database):
    with TestClient(main.app) as test_client:
        yield test_client


@pytest.fixture
def employee_data(employee_database):
    employee = {
        "firstName": "Anna",
        "lastName": "Andersson",
        "email": f"personnel-test-{uuid4().hex}@example.com",
        "phone": "",
        "active": True,
    }

    try:
        yield employee
    finally:
        # The unique email limits cleanup to this test's row, even if it fails.
        with employee_database() as connection:
            with connection.cursor() as cursor:
                cursor.execute(
                    "DELETE FROM employees WHERE email = %s",
                    (employee["email"],),
                )


@pytest.fixture
def created_employee(client, employee_data):
    response = client.post("/employees", json=employee_data)
    response.raise_for_status()
    return response.json()


def test_post_creates_employee(client, employee_data):
    # Arrange
    expected_employee = employee_data.copy()

    # Act
    response = client.post("/employees", json=employee_data)

    # Assert
    assert response.status_code == 201
    created_employee = response.json()
    employee_id = created_employee["id"]
    assert isinstance(employee_id, str)
    assert created_employee == {**expected_employee, "id": employee_id}


def test_get_lists_created_employee(client, created_employee):
    # Arrange
    expected_employee = created_employee

    # Act
    response = client.get("/employees")

    # Assert
    assert response.status_code == 200
    assert expected_employee in response.json()


def test_put_updates_employee(client, employee_data, created_employee):
    # Arrange
    employee_id = created_employee["id"]
    updated_input = {
        **employee_data,
        "firstName": "Annika",
        "phone": "0701234567",
        "active": False,
    }
    expected_employee = {**updated_input, "id": employee_id}

    # Act
    response = client.put(f"/employees/{employee_id}", json=updated_input)
    list_response = client.get("/employees")

    # Assert
    assert response.status_code == 200
    assert response.json() == expected_employee
    assert list_response.status_code == 200
    assert expected_employee in list_response.json()
    assert created_employee not in list_response.json()


def test_delete_removes_employee(client, created_employee):
    # Arrange
    employee_id = created_employee["id"]

    # Act
    response = client.delete(f"/employees/{employee_id}")
    list_response = client.get("/employees")

    # Assert
    assert response.status_code == 204
    assert response.content == b""
    assert list_response.status_code == 200
    remaining_ids = [employee["id"] for employee in list_response.json()]
    assert employee_id not in remaining_ids


@pytest.mark.parametrize("method", ["PUT", "DELETE"])
def test_missing_employee_returns_404(client, employee_data, created_employee, method):
    # Arrange
    employee_path = f"/employees/{created_employee['id']}"
    client.delete(employee_path).raise_for_status()
    request_body = employee_data if method == "PUT" else None

    # Act
    response = client.request(method, employee_path, json=request_body)

    # Assert
    assert response.status_code == 404

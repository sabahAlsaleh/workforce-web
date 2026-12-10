import pytest
from pydantic import ValidationError

from models import EmployeeInput


@pytest.fixture
def employee_data():
    return {
        "firstName": "Anna",
        "lastName": "Andersson",
        "email": "anna@example.com",
        "phone": "",
        "active": True,
    }


def test_accepts_valid_employee(employee_data):
    # Arrange
    expected_employee = employee_data.copy()

    # Act
    employee = EmployeeInput(**employee_data)

    # Assert
    assert employee.model_dump() == expected_employee


@pytest.mark.parametrize("field", ["firstName", "lastName", "email", "phone", "active"])
def test_requires_each_field(employee_data, field):
    # Arrange
    del employee_data[field]

    # Act
    with pytest.raises(ValidationError) as error:
        EmployeeInput(**employee_data)

    # Assert
    assert error.value.errors()[0]["loc"] == (field,)
    assert error.value.errors()[0]["type"] == "missing"


@pytest.mark.parametrize("field", ["firstName", "lastName"])
@pytest.mark.parametrize("name", ["", "   "])
def test_rejects_blank_names(employee_data, field, name):
    # Arrange
    employee_data[field] = name

    # Act
    with pytest.raises(ValidationError) as error:
        EmployeeInput(**employee_data)

    # Assert
    assert error.value.errors()[0]["loc"] == (field,)


def test_rejects_invalid_email(employee_data):
    # Arrange
    employee_data["email"] = "anna.example.com"

    # Act
    with pytest.raises(ValidationError) as error:
        EmployeeInput(**employee_data)

    # Assert
    assert error.value.errors()[0]["loc"] == ("email",)


@pytest.mark.parametrize(
    ("field", "long_value"),
    [
        ("firstName", "a" * 101),
        ("lastName", "a" * 101),
        ("email", "a" * 244 + "@example.com"),
        ("phone", "1" * 31),
    ],
)
def test_rejects_values_over_maximum_length(employee_data, field, long_value):
    # Arrange
    employee_data[field] = long_value

    # Act
    with pytest.raises(ValidationError) as error:
        EmployeeInput(**employee_data)

    # Assert
    assert error.value.errors()[0]["loc"] == (field,)
    assert error.value.errors()[0]["type"] == "string_too_long"

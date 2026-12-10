from pydantic import BaseModel, Field


class EmployeeInput(BaseModel):
    # Require a non-whitespace character so blank names are rejected.
    firstName: str = Field(max_length=100, pattern=r"\S")
    lastName: str = Field(max_length=100, pattern=r"\S")
    email: str = Field(max_length=255, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    phone: str = Field(max_length=30)
    # Require a JSON boolean so Pydantic does not coerce values such as "false".
    active: bool = Field(strict=True)

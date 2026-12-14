from datetime import date, datetime
from decimal import Decimal
from uuid import UUID
from typing import Literal

from pydantic import BaseModel, Field, ConfigDict, field_validator

class TransactionCreate(BaseModel):
    @field_validator("description", "category")
    @classmethod
    def reject_blank_text(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Field cannot be empty or whitespace only")
        return value
    transaction_date: date
    description: str = Field(
        ...,
        min_length=1,
        max_length=500
    )

    amount: Decimal = Field(
        ...,
        gt=0,
        max_digits=14,
        decimal_places=2
    )

    currency: str = Field(
    default="INR",
    min_length=3,
    max_length=3,
    pattern=r"^[A-Za-z]{3}$")

    transaction_type: Literal["income", "expense"]

    category: str = Field(
        default="Uncategorized",
        max_length=100
    )


class TransactionResponse(BaseModel):

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    transaction_date: date
    description: str
    amount: Decimal
    currency: str
    transaction_type: str
    category: str
    created_at: datetime
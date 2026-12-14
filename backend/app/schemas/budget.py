
from datetime import date
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field, ConfigDict


class BudgetCreate(BaseModel):
    category: str = Field(..., min_length=1, max_length=100)
    monthly_limit: Decimal = Field(
        ...,
        gt=0,
        max_digits=14,
        decimal_places=2
    )
    month: date


class BudgetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    category: str
    monthly_limit: Decimal
    month: date

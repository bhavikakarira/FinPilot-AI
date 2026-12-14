from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, computed_field


class FinancialGoalCreate(BaseModel):
    goal_name: str = Field(..., min_length=1, max_length=100)
    target_amount: Decimal = Field(..., gt=0)
    current_amount: Decimal = Field(default=0, ge=0)
    target_date: date | None = None


class FinancialGoalResponse(BaseModel):
    id: UUID
    user_id: UUID
    goal_name: str
    target_amount: Decimal
    current_amount: Decimal
    target_date: date | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

    @computed_field
    @property
    def progress_percentage(self) -> float:
        return round(
            float(self.current_amount / self.target_amount) * 100,
            2
        )
    @computed_field
    @property
    def monthly_savings_required(self) -> float | None:
        if self.target_date is None:
            return None

        today = date.today()

        months_remaining = (
            (self.target_date.year - today.year) * 12
            + (self.target_date.month - today.month)
        )

        if self.target_date.day < today.day:
            months_remaining -= 1

        if months_remaining <= 0:
            return round(
                float(self.target_amount - self.current_amount), 2
            )

        remaining_amount = self.target_amount - self.current_amount

        if remaining_amount <= 0:
            return 0.0

        return round(float(remaining_amount) / months_remaining, 2)
class FinancialGoalContribution(BaseModel):
    amount: Decimal = Field(..., gt=0)
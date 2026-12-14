import uuid
from datetime import date, datetime

from sqlalchemy import (
    Column,
    Date,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    CheckConstraint
)
from sqlalchemy.dialects.postgresql import UUID

from app.db.base import Base


class FinancialGoal(Base):
    __tablename__ = "financial_goals"
    __table_args__ = (
    CheckConstraint(
        "target_amount > 0",
        name="check_goal_target_positive"
    ),
    CheckConstraint(
        "current_amount >= 0",
        name="check_goal_current_nonnegative"
    ),
    CheckConstraint(
        "length(trim(goal_name)) > 0",
        name="check_goal_name_not_empty"
    ),
)
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id"),
        nullable=False
    )

    goal_name = Column(String(100), nullable=False)

    target_amount = Column(Numeric(12, 2), nullable=False)

    current_amount = Column(
        Numeric(12, 2),
        default=0,
        nullable=False
    )

    target_date = Column(Date, nullable=True)

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )
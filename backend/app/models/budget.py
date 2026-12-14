import uuid

from sqlalchemy import (
    Column,
    Date,
    Numeric,
    String,
    ForeignKey,
    CheckConstraint,
    UniqueConstraint
)

from sqlalchemy.dialects.postgresql import UUID

from app.db.base import Base

class Budget(Base):
    __tablename__ = "budgets"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    category = Column(
        String(100),
        nullable=False
    )

    monthly_limit = Column(
        Numeric(14, 2),
        nullable=False
    )

    month = Column(
        Date,
        nullable=False
    )

    __table_args__ = (
    CheckConstraint(
        "monthly_limit > 0",
        name="check_positive_budget"
    ),
    UniqueConstraint(
        "user_id",
        "category",
        "month",
        name="uq_budget_user_category_month"
    ),
)
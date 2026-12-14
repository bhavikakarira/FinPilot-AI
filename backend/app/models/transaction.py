
import uuid

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    String,
    Date,
    DateTime,
    ForeignKey,
    Numeric,
    CheckConstraint,
    func,
    Uuid
)

from sqlalchemy.orm import (
    Mapped,
    mapped_column,
    relationship
)

from app.db.base import Base


class Transaction(Base):

    __tablename__ = "transactions"

    __table_args__ = (
        CheckConstraint(
            "amount >= 0",
            name="check_transaction_amount_nonnegative"
        ),
        CheckConstraint(
            "transaction_type IN ('income', 'expense')",
            name="check_transaction_type"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    transaction_date: Mapped[date] = mapped_column(
        Date,
        nullable=False
    )

    description: Mapped[str] = mapped_column(
        String(500),
        nullable=False
    )

    amount: Mapped[Decimal] = mapped_column(
        Numeric(14, 2),
        nullable=False
    )

    currency: Mapped[str] = mapped_column(
        String(3),
        default="INR",
        nullable=False
    )

    transaction_type: Mapped[str] = mapped_column(
        String(10),
        nullable=False
    )

    category: Mapped[str] = mapped_column(
        String(100),
        default="Uncategorized",
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    user = relationship(
        "User",
        back_populates="transactions"
    )

import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from sqlalchemy.exc import SQLAlchemyError

from app.db.session import get_db
from app.models.transaction import Transaction
from app.models.user import User
from app.services.authentication import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(
    prefix="/analytics",
    tags=["Financial Analytics"]
)


@router.get("/expenses/by-category")
def get_expenses_by_category(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.id

    try:
        # Group expenses by category and calculate totals
        results = (
            db.query(
                Transaction.category,
                func.sum(Transaction.amount).label("total_amount")
            )
            .filter(
                Transaction.user_id == user_id,
                Transaction.transaction_type == "expense"
            )
            .group_by(Transaction.category)
            .order_by(func.sum(Transaction.amount).desc())
            .all()
        )

        # Format results
        breakdown = [
            {
                "category": category,
                "total_amount": round(float(total_amount), 2)
            }
            for category, total_amount in results
        ]

        # Calculate total expenses
        total_expenses = sum(
            item["total_amount"] for item in breakdown
        )

        return {
            "user_id": str(user_id),
            "currency": "INR",
            "total_expenses": round(total_expenses, 2),
            "categories": breakdown
        }

    except SQLAlchemyError:
        logger.exception(
            "Failed to generate expense breakdown for user %s",
            user_id
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to generate expense analytics. Please try again."
        )
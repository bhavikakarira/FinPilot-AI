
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


@router.get("/summary")
def get_financial_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.id

    try:
        # Calculate total income
        total_income = (
            db.query(func.coalesce(func.sum(Transaction.amount), 0))
            .filter(
                Transaction.user_id == user_id,
                Transaction.transaction_type == "income"
            )
            .scalar()
        )

        # Calculate total expenses
        total_expenses = (
            db.query(func.coalesce(func.sum(Transaction.amount), 0))
            .filter(
                Transaction.user_id == user_id,
                Transaction.transaction_type == "expense"
            )
            .scalar()
        )

        # Calculate net cash flow
        net_cash_flow = total_income - total_expenses

        # Calculate savings rate
        if total_income > 0:
            savings_rate = (
                net_cash_flow / total_income
            ) * 100
        else:
            savings_rate = 0

        # Return financial summary
        return {
            "user_id": str(user_id),
            "currency": "INR",
            "total_income": round(float(total_income), 2),
            "total_expenses": round(float(total_expenses), 2),
            "net_cash_flow": round(float(net_cash_flow), 2),
            "total_balance": round(float(net_cash_flow), 2),
            "savings_rate": round(float(savings_rate), 2)
        }

    except SQLAlchemyError:
        logger.exception(
            "Failed to generate financial summary for user %s",
            user_id
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to generate financial summary. Please try again."
        )


@router.get("/monthly")
def get_monthly_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.id

    try:
        # Define the month expression
        month_expr = func.date_trunc(
            "month",
            Transaction.transaction_date
        )

        # Group transactions by month and type
        results = (
            db.query(
                month_expr.label("month"),
                Transaction.transaction_type,
                func.sum(Transaction.amount).label("total")
            )
            .filter(
                Transaction.user_id == user_id
            )
            .group_by(
                month_expr,
                Transaction.transaction_type
            )
            .order_by(month_expr)
            .all()
        )

        # Organize monthly data
        monthly_data = {}

        for month, transaction_type, total in results:
            month_key = month.strftime("%Y-%m")

            if month_key not in monthly_data:
                monthly_data[month_key] = {
                    "income": 0.0,
                    "expenses": 0.0
                }

            if transaction_type == "income":
                monthly_data[month_key]["income"] = round(
                    float(total), 2
                )

            elif transaction_type == "expense":
                monthly_data[month_key]["expenses"] = round(
                    float(total), 2
                )

        # Calculate monthly cash flow
        response = []

        for month, values in monthly_data.items():
            net_cash_flow = (
                values["income"] - values["expenses"]
            )

            response.append({
                "month": month,
                "income": values["income"],
                "expenses": values["expenses"],
                "net_cash_flow": round(net_cash_flow, 2)
            })

        return {
            "user_id": str(user_id),
            "currency": "INR",
            "monthly_data": response
        }

    except SQLAlchemyError:
        logger.exception(
            "Failed to generate monthly analytics for user %s",
            user_id
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to generate monthly analytics. Please try again."
        )

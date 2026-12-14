import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.db.session import get_db
from app.models import Transaction, User
from app.services.authentication import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/insights",
    tags=["Financial Insights"]
)


# GET: Financial summary for the authenticated user
# GET: Financial summary for the authenticated user
@router.get("/summary")
def financial_insights_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        transactions = db.query(Transaction).filter(
            Transaction.user_id == current_user.id
        ).all()

        if not transactions:
            return {
                "message": "No transactions available to generate insights."
            }

        total_income = sum(
            float(t.amount)
            for t in transactions
            if t.transaction_type == "income"
        )

        total_expenses = sum(
            float(t.amount)
            for t in transactions
            if t.transaction_type == "expense"
        )

        net_savings = total_income - total_expenses

        savings_rate = (
            round((net_savings / total_income) * 100, 2)
            if total_income > 0
            else 0
        )

        return {
            "total_income": round(total_income, 2),
            "total_expenses": round(total_expenses, 2),
            "net_savings": round(net_savings, 2),
            "savings_rate_percentage": savings_rate
        }

    except SQLAlchemyError:
        logger.exception(
            "Failed to generate financial insights summary for user %s",
            current_user.id
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to generate financial insights. Please try again."
        )

# GET: Spending breakdown by category
@router.get("/spending-by-category")
def spending_by_category(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        expenses = db.query(Transaction).filter(
            Transaction.user_id == current_user.id,
            Transaction.transaction_type == "expense"
        ).all()

        if not expenses:
            return {
                "message": "No expense transactions available."
            }

        spending = {}

        for transaction in expenses:
            category = transaction.category or "Uncategorized"
            spending[category] = (
                spending.get(category, 0) + float(transaction.amount)
            )

        spending = {
            category: round(amount, 2)
            for category, amount in spending.items()
        }

        total_expenses = sum(spending.values())

        return {
            "total_expenses": round(total_expenses, 2),
            "spending_by_category": spending
        }

    except SQLAlchemyError:
        logger.exception(
            "Failed to generate spending breakdown for user %s",
            current_user.id
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to generate spending insights. Please try again."
        )

# GET: Income vs expenses analysis
# GET: Income vs expenses analysis
@router.get("/income-vs-expenses")
def income_vs_expenses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        transactions = db.query(Transaction).filter(
            Transaction.user_id == current_user.id
        ).all()

        total_income = sum(
            float(t.amount)
            for t in transactions
            if t.transaction_type == "income"
        )

        total_expenses = sum(
            float(t.amount)
            for t in transactions
            if t.transaction_type == "expense"
        )

        expense_ratio = (
            round((total_expenses / total_income) * 100, 2)
            if total_income > 0
            else 0
        )

        income_expense_ratio = (
            round(total_income / total_expenses, 2)
            if total_expenses > 0
            else None
        )

        if total_expenses > total_income:
            financial_status = "Overspending"
        elif total_expenses == total_income:
            financial_status = "Breaking Even"
        else:
            financial_status = "Saving Money"

        return {
            "total_income": round(total_income, 2),
            "total_expenses": round(total_expenses, 2),
            "expense_ratio_percentage": expense_ratio,
            "income_expense_ratio": income_expense_ratio,
            "financial_status": financial_status
        }

    except SQLAlchemyError:
        logger.exception(
            "Failed to generate income versus expenses analysis for user %s",
            current_user.id
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to generate income and expense analysis. Please try again."
        )


# GET: Savings behavior analysis
@router.get("/savings-behavior")
def savings_behavior(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        transactions = db.query(Transaction).filter(
            Transaction.user_id == current_user.id
        ).all()

        total_income = sum(
            float(t.amount)
            for t in transactions
            if t.transaction_type == "income"
        )

        total_expenses = sum(
            float(t.amount)
            for t in transactions
            if t.transaction_type == "expense"
        )

        savings = total_income - total_expenses

        savings_rate = (
            round((savings / total_income) * 100, 2)
            if total_income > 0
            else 0
        )

        if savings_rate < 0:
            behavior = "Negative Savings"
            message = "You are spending more than your income."
        elif savings_rate < 10:
            behavior = "Low Savings"
            message = "Try to increase your savings gradually."
        elif savings_rate < 20:
            behavior = "Moderate Savings"
            message = "You have a reasonable savings habit. Keep improving."
        elif savings_rate < 30:
            behavior = "Good Savings"
            message = "You are maintaining a healthy savings habit."
        else:
            behavior = "Excellent Savings"
            message = "You are saving a strong portion of your income."

        return {
            "total_income": round(total_income, 2),
            "total_expenses": round(total_expenses, 2),
            "total_savings": round(savings, 2),
            "savings_rate_percentage": savings_rate,
            "savings_behavior": behavior,
            "insight": message
        }

    except SQLAlchemyError:
        logger.exception(
            "Failed to generate savings behavior analysis for user %s",
            current_user.id
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to generate savings insights. Please try again."
        )
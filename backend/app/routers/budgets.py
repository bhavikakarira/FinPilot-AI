
import logging
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.budget import Budget
from app.models.user import User
from app.models.transaction import Transaction
from app.schemas.budget import BudgetCreate, BudgetResponse
from app.services.authentication import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/budgets",
    tags=["Budgets"]
)


def get_month_range(month: date):
    month_start = date(month.year, month.month, 1)

    if month.month == 12:
        next_month = date(month.year + 1, 1, 1)
    else:
        next_month = date(month.year, month.month + 1, 1)

    return month_start, next_month


def calculate_category_spending(
    db: Session,
    user_id,
    category: str,
    month_start: date,
    next_month: date
):
    return db.query(
        func.coalesce(func.sum(Transaction.amount), 0)
    ).filter(
        Transaction.user_id == user_id,
        func.lower(func.trim(Transaction.category))
        == category.strip().lower(),
        func.lower(func.trim(Transaction.transaction_type)) == "expense",
        Transaction.transaction_date >= month_start,
        Transaction.transaction_date < next_month
    ).scalar()


@router.post(
    "/",
    response_model=BudgetResponse,
    status_code=status.HTTP_201_CREATED
)
def create_budget(
    budget_data: BudgetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    month_start, _ = get_month_range(budget_data.month)

    existing_budget = db.query(Budget).filter(
        Budget.user_id == current_user.id,
        func.lower(func.trim(Budget.category))
        == budget_data.category.strip().lower(),
        Budget.month == month_start
    ).first()

    if existing_budget:
        raise HTTPException(
            status_code=409,
            detail="Budget already exists for this category and month"
        )

    new_budget = Budget(
        user_id=current_user.id,
        category=budget_data.category.strip(),
        monthly_limit=budget_data.monthly_limit,
        month=month_start
    )

    try:
        db.add(new_budget)
        db.commit()
        db.refresh(new_budget)

    except SQLAlchemyError:
        db.rollback()
        logger.exception("Failed to create budget")
        raise HTTPException(
            status_code=500,
            detail="Unable to create budget. Please try again."
        )

    return new_budget


@router.get(
    "/",
    response_model=list[BudgetResponse]
)
def get_budgets(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return (
            db.query(Budget)
            .filter(Budget.user_id == current_user.id)
            .order_by(Budget.month.desc(), Budget.category)
            .all()
        )

    except SQLAlchemyError:
        logger.exception("Failed to fetch budgets")
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve budgets. Please try again."
        )


@router.get("/status")
def get_budget_status(
    month: date,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        month_start, next_month = get_month_range(month)

        budgets = db.query(Budget).filter(
            Budget.user_id == current_user.id,
            Budget.month == month_start
        ).all()

        results = []

        for budget in budgets:
            spent = calculate_category_spending(
                db=db,
                user_id=current_user.id,
                category=budget.category,
                month_start=month_start,
                next_month=next_month
            )

            spent = float(spent or 0)
            budget_limit = float(budget.monthly_limit)
            remaining = round(budget_limit - spent, 2)

            utilization = (
                round((spent / budget_limit) * 100, 2)
                if budget_limit > 0 else 0
            )

            if utilization >= 100:
                spending_status = "Exceeded"
            elif utilization >= 80:
                spending_status = "Near limit"
            else:
                spending_status = "Within budget"

            results.append({
                "category": budget.category,
                "budget_limit": budget_limit,
                "spent": round(spent, 2),
                "remaining": remaining,
                "utilization_percentage": utilization,
                "status": spending_status
            })

        return {
            "user_id": str(current_user.id),
            "month": month_start.isoformat(),
            "currency": "INR",
            "budgets": results
        }

    except SQLAlchemyError:
        logger.exception("Failed to calculate budget status")
        raise HTTPException(
            status_code=500,
            detail="Unable to calculate budget status. Please try again."
        )


@router.get("/alerts")
def get_budget_alerts(
    month: date,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        month_start, next_month = get_month_range(month)

        budgets = db.query(Budget).filter(
            Budget.user_id == current_user.id,
            Budget.month == month_start
        ).all()

        alerts = []

        for budget in budgets:
            spent = calculate_category_spending(
                db=db,
                user_id=current_user.id,
                category=budget.category,
                month_start=month_start,
                next_month=next_month
            )

            spent = float(spent or 0)
            budget_limit = float(budget.monthly_limit)

            utilization = (
                (spent / budget_limit) * 100
                if budget_limit > 0 else 0
            )

            remaining = round(budget_limit - spent, 2)

            if utilization >= 100:
                alert_level = "critical"
                message = (
                    f"You have reached or exceeded your "
                    f"{budget.category} budget limit!"
                )
            elif utilization >= 80:
                alert_level = "warning"
                message = (
                    f"You are approaching your "
                    f"{budget.category} budget limit."
                )
            else:
                continue

            alerts.append({
                "category": budget.category,
                "alert_level": alert_level,
                "message": message,
                "budget_limit": round(budget_limit, 2),
                "spent": round(spent, 2),
                "remaining": remaining,
                "utilization_percentage": round(utilization, 2)
            })

        return {
            "user_id": str(current_user.id),
            "month": month_start.isoformat(),
            "alerts": alerts
        }

    except SQLAlchemyError:
        logger.exception("Failed to retrieve budget alerts")
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve budget alerts. Please try again."
        )

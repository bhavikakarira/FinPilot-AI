
from datetime import date
from uuid import UUID

from sqlalchemy.orm import Session

from app.models.transaction import Transaction
from app.models.budget import Budget
from app.models.financial_goal import FinancialGoal


def get_user_transactions(db: Session, user_id: UUID):
    return (
        db.query(Transaction)
        .filter(Transaction.user_id == user_id)
        .order_by(Transaction.transaction_date.desc())
        .all()
    )


def get_user_budgets(db: Session, user_id: UUID):
    return (
        db.query(Budget)
        .filter(Budget.user_id == user_id)
        .order_by(Budget.month.desc())
        .all()
    )


def get_user_financial_goals(db: Session, user_id: UUID):
    return (
        db.query(FinancialGoal)
        .filter(FinancialGoal.user_id == user_id)
        .order_by(FinancialGoal.created_at.desc())
        .all()
    )


def calculate_financial_goal_context(goals):
    goal_context = []

    for goal in goals:
        target_amount = float(goal.target_amount)
        current_amount = float(goal.current_amount)

        remaining_amount = max(target_amount - current_amount, 0)

        progress_percentage = (
            (current_amount / target_amount) * 100
            if target_amount > 0
            else 0
        )

        goal_context.append({
            "goal_name": goal.goal_name,
            "target_amount": round(target_amount, 2),
            "current_amount": round(current_amount, 2),
            "remaining_amount": round(remaining_amount, 2),
            "progress_percentage": round(progress_percentage, 2),
            "target_date": (
                goal.target_date.isoformat()
                if goal.target_date
                else None
            )
        })

    return goal_context


def calculate_budget_context(budgets):
    budget_context = []

    for budget in budgets:
        budget_context.append({
            "category": budget.category,
            "monthly_limit": round(float(budget.monthly_limit), 2),
            "month": budget.month.isoformat()
        })

    return budget_context


def calculate_budget_usage(budgets, transactions):
    budget_usage = []

    for budget in budgets:
        budget_month = budget.month

        # Include only expenses belonging to this budget's month.
        spent = sum(
            float(transaction.amount)
            for transaction in transactions
            if (
                transaction.transaction_type == "expense"
                and transaction.category == budget.category
                and transaction.transaction_date.year == budget_month.year
                and transaction.transaction_date.month == budget_month.month
            )
        )

        monthly_limit = float(budget.monthly_limit)
        remaining = monthly_limit - spent

        usage_percentage = (
            (spent / monthly_limit) * 100
            if monthly_limit > 0
            else 0
        )

        budget_usage.append({
            "category": budget.category,
            "monthly_limit": round(monthly_limit, 2),
            "spent": round(spent, 2),
            "remaining": round(remaining, 2),
            "usage_percentage": round(usage_percentage, 2),
            "month": budget_month.isoformat()
        })

    return budget_usage


def calculate_financial_totals(transactions):
    total_income = sum(
        float(transaction.amount)
        for transaction in transactions
        if transaction.transaction_type == "income"
    )

    total_expenses = sum(
        float(transaction.amount)
        for transaction in transactions
        if transaction.transaction_type == "expense"
    )

    net_savings = total_income - total_expenses

    savings_rate = (
        (net_savings / total_income) * 100
        if total_income > 0
        else 0
    )

    return {
        "total_income": round(total_income, 2),
        "total_expenses": round(total_expenses, 2),
        "net_savings": round(net_savings, 2),
        "savings_rate": round(savings_rate, 2)
    }


def calculate_spending_by_category(transactions):
    spending_by_category = {}

    for transaction in transactions:
        if transaction.transaction_type == "expense":
            category = transaction.category or "Uncategorized"

            spending_by_category[category] = (
                spending_by_category.get(category, 0)
                + float(transaction.amount)
            )

    return {
        category: round(amount, 2)
        for category, amount in spending_by_category.items()
    }


def build_financial_context(db: Session, user_id: UUID):
    transactions = get_user_transactions(db, user_id)
    budgets = get_user_budgets(db, user_id)
    goals = get_user_financial_goals(db, user_id)

    financial_totals = calculate_financial_totals(transactions)

    return {
        **financial_totals,
        "spending_by_category": calculate_spending_by_category(
            transactions
        ),
        "transaction_count": len(transactions),
        "budgets": calculate_budget_context(budgets),
        "budget_usage": calculate_budget_usage(
            budgets,
            transactions
        ),
        "financial_goals": calculate_financial_goal_context(goals),
        "data_scope": {
            "transactions": "All available transaction records",
            "budget_usage": "Calculated separately for each budget month",
            "financial_goals": "All financial goals belonging to the user"
        }
    }

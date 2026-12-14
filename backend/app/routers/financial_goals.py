
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import User, FinancialGoal
from app.schemas.financial_goal import (
    FinancialGoalCreate,
    FinancialGoalResponse,
    FinancialGoalContribution
)
from app.services.authentication import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/financial-goals",
    tags=["Financial Goals"]
)


# POST: Create a financial goal for the authenticated user
@router.post(
    "/",
    response_model=FinancialGoalResponse,
    status_code=status.HTTP_201_CREATED
)
def create_financial_goal(
    goal: FinancialGoalCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Prevent initial savings from exceeding the target
    if goal.current_amount > goal.target_amount:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current savings cannot exceed the target amount."
        )

    new_goal = FinancialGoal(
        user_id=current_user.id,
        goal_name=goal.goal_name,
        target_amount=goal.target_amount,
        current_amount=goal.current_amount,
        target_date=goal.target_date
    )

    try:
        db.add(new_goal)
        db.commit()
        db.refresh(new_goal)

    except SQLAlchemyError:
        db.rollback()
        logger.exception("Failed to create financial goal")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create financial goal. Please try again."
        )

    return new_goal


# GET: Retrieve financial goals for the authenticated user
@router.get("/", response_model=list[FinancialGoalResponse])
def get_financial_goals(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        goals = (
            db.query(FinancialGoal)
            .filter(FinancialGoal.user_id == current_user.id)
            .order_by(FinancialGoal.created_at.desc())
            .all()
        )

        return goals

    except SQLAlchemyError:
        logger.exception("Failed to retrieve financial goals")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to retrieve financial goals. Please try again."
        )


# POST: Add a contribution to a financial goal
@router.post("/{goal_id}/contribute")
def contribute_to_goal(
    goal_id: str,
    contribution: FinancialGoalContribution,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Fetch the goal belonging to the authenticated user
    try:
        goal = (
            db.query(FinancialGoal)
            .filter(
                FinancialGoal.id == goal_id,
                FinancialGoal.user_id == current_user.id
            )
            .first()
        )

    except SQLAlchemyError:
        logger.exception("Failed to fetch financial goal for contribution")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to process contribution. Please try again."
        )

    if not goal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Financial goal not found."
        )

    # Prevent contributions from exceeding the target
    remaining_amount = goal.target_amount - goal.current_amount

    if contribution.amount > remaining_amount:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Contribution exceeds the remaining goal amount of {remaining_amount}."
        )

    # Update contribution
    try:
        goal.current_amount += contribution.amount
        db.commit()
        db.refresh(goal)

    except SQLAlchemyError:
        db.rollback()
        logger.exception("Failed to add contribution to financial goal")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to add contribution. Please try again."
        )

    return {
        "message": "Contribution added successfully",
        "goal_id": goal.id,
        "current_amount": goal.current_amount,
        "target_amount": goal.target_amount
    }

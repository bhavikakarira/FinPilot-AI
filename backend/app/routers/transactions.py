
from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from uuid import UUID
import logging

from app.db.session import get_db
from app.models.transaction import Transaction
from app.models.user import User
from app.schemas.transaction import TransactionCreate, TransactionResponse
from app.services.authentication import get_current_user


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/transactions",
    tags=["Transactions"]
)


# POST: Create a transaction
@router.post(
    "/",
    response_model=TransactionResponse,
    status_code=status.HTTP_201_CREATED
)
def create_transaction(
    transaction_data: TransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_transaction = Transaction(
        user_id=current_user.id,
        transaction_date=transaction_data.transaction_date,
        description=transaction_data.description,
        amount=transaction_data.amount,
        currency=transaction_data.currency.upper(),
        transaction_type=transaction_data.transaction_type,
        category=transaction_data.category
    )

    try:
        db.add(new_transaction)
        db.commit()
        db.refresh(new_transaction)

    except SQLAlchemyError:
        db.rollback()
        logger.exception("Failed to create transaction")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create transaction. Please try again."
        )

    return new_transaction


# GET: Retrieve all transactions for the authenticated user
@router.get(
    "/",
    response_model=list[TransactionResponse]
)
def get_transactions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        transactions = (
            db.query(Transaction)
            .filter(Transaction.user_id == current_user.id)
            .order_by(Transaction.transaction_date.desc())
            .all()
        )

        return transactions

    except SQLAlchemyError:
        logger.exception("Failed to fetch transactions")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to retrieve transactions. Please try again."
        )


# PUT: Update an existing transaction
@router.put(
    "/{transaction_id}",
    response_model=TransactionResponse
)
def update_transaction(
    transaction_id: UUID,
    transaction_data: TransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        transaction = (
            db.query(Transaction)
            .filter(
                Transaction.id == transaction_id,
                Transaction.user_id == current_user.id
            )
            .first()
        )

        if transaction is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Transaction not found."
            )

        transaction.transaction_date = transaction_data.transaction_date
        transaction.description = transaction_data.description
        transaction.amount = transaction_data.amount
        transaction.currency = transaction_data.currency.upper()
        transaction.transaction_type = transaction_data.transaction_type
        transaction.category = transaction_data.category

        db.commit()
        db.refresh(transaction)

        return transaction

    except HTTPException:
        raise

    except SQLAlchemyError:
        db.rollback()
        logger.exception("Failed to update transaction")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update transaction. Please try again."
        )


# DELETE: Delete an existing transaction
@router.delete(
    "/{transaction_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_transaction(
    transaction_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        transaction = (
            db.query(Transaction)
            .filter(
                Transaction.id == transaction_id,
                Transaction.user_id == current_user.id
            )
            .first()
        )

        if transaction is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Transaction not found."
            )

        db.delete(transaction)
        db.commit()

        return None

    except HTTPException:
        raise

    except SQLAlchemyError:
        db.rollback()
        logger.exception("Failed to delete transaction")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to delete transaction. Please try again."
        )

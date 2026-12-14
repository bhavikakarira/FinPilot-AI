
import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.services.authentication import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.ai_chat import AIChatRequest
from app.services.financial_context import build_financial_context
from app.services.ai_service import get_ai_response

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/ai",
    tags=["AI Financial Assistant"]
)


@router.post("/chat")
def ai_chat(
    request: AIChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.id

    # Retrieve the user's financial information
    try:
        financial_context = build_financial_context(db, user_id)

    except SQLAlchemyError:
        logger.exception(
            "Database error while building financial context."
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve financial context. Please try again."
        )

    except Exception:
        logger.exception(
            "Unexpected error while building financial context."
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to prepare financial context. Please try again."
        )

    # Generate AI response using financial context and conversation history
    try:
        ai_result = get_ai_response(
            question=request.question,
            financial_context=financial_context,
            history=request.history
        )

        return ai_result

    except Exception:
        logger.exception("AI chat response generation failed.")

        raise HTTPException(
            status_code=502,
            detail="The AI assistant is temporarily unavailable. Please try again."
        )

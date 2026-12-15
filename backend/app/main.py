from contextlib import asynccontextmanager
from app.routers.transactions import router as transactions_router
from fastapi import FastAPI, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.routers.analytics import router as analytics_router
from app.core.config import settings
from app.db.base import Base
from app.db.session import engine, get_db
from app.routers.expense_analytics import router as expense_analytics_router
from app.routers.budgets import router as budgets_router
# Import models so SQLAlchemy registers the tables
from app.models import User, Transaction, Budget, FinancialGoal
from app.routers.financial_goals import router as financial_goals_router
from app.routers.insights import router as insights_router
from app.routers import ai_chat
from app.routers import auth
import logging
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from slowapi import _rate_limit_exceeded_handler
from app.core.limiter import limiter
from fastapi.middleware.cors import CORSMiddleware
from app.core.logging_config import setup_logging

logger = logging.getLogger(__name__)
@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.APP_ENV != "production":
        Base.metadata.create_all(bind=engine)

    logger.info("FinPilot AI application initialized")
    yield
    logger.info("FinPilot AI application shutting down")

app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered Personal CFO and Financial Planning Platform",
    version="1.0.0",
    lifespan=lifespan
)

app.state.limiter = limiter
app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://fin-pilot-ai-drab.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

setup_logging()


app.add_middleware(SlowAPIMiddleware)
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception(
        "Unhandled exception occurred while processing %s %s",
        request.method,
        request.url.path,
    )

    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal server error. Please try again later."
        },
    )
app.include_router(transactions_router)
app.include_router(analytics_router)
app.include_router(expense_analytics_router)
app.include_router(budgets_router)
app.include_router(financial_goals_router)
app.include_router(insights_router)
app.include_router(ai_chat.router)
app.include_router(auth.router)

@app.get("/")
def home():

    return {
        "application": "FinPilot AI",
        "message": "Welcome to your Personal CFO!",
        "status": "running"
    }


@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "application": "FinPilot AI"
    }


@app.get("/health/db")
def database_health(db: Session = Depends(get_db)):

    try:
        db.execute(text("SELECT 1"))

        return {
            "database": "connected",
            "status": "healthy"
        }

    except Exception:
        logger.exception("Database health check failed")

        return JSONResponse(
            status_code=503,
            content={
                "database": "disconnected",
                "status": "unhealthy",
                "message": "Database connection unavailable"
            }
        )
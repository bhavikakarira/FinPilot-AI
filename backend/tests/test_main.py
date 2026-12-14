from fastapi.testclient import TestClient
from app.main import app
import pytest
from jose import jwt
from datetime import datetime, timedelta, timezone
from app.services.security import JWT_SECRET_KEY, JWT_ALGORITHM
from unittest.mock import MagicMock
from app.db.session import get_db
from sqlalchemy.exc import IntegrityError
import asyncio
from starlette.requests import Request
from app.main import global_exception_handler
import json
from app.schemas.transaction import TransactionCreate
from pydantic import ValidationError
from sqlalchemy.exc import SQLAlchemyError
from fastapi import HTTPException
from app.routers.transactions import create_transaction


@pytest.mark.parametrize(
    "endpoint",
    [
        "/transactions",
        "/budgets",
        "/financial-goals",
        "/insights/summary",
        "/analytics/expenses/by-category",
    ],
)
def test_protected_endpoints_reject_unauthorized_users(endpoint):
    response = client.get(endpoint)

    assert response.status_code == 401
client = TestClient(app)


def test_home_endpoint():
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["application"] == "FinPilot AI"
    assert response.json()["status"] == "running"


def test_health_endpoint():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_database_health_endpoint():
    response = client.get("/health/db")

    assert response.status_code == 200
    assert response.json()["database"] == "connected"
    assert response.json()["status"] == "healthy"

def test_unauthorized_analytics_access():
    response = client.get("/analytics/summary")

    assert response.status_code == 401

def test_invalid_token_rejected():
    headers = {
        "Authorization": "Bearer invalid.token.value"
    }

    response = client.get(
        "/analytics/summary",
        headers=headers
    )

    assert response.status_code == 401

def test_expired_token_rejected():
    expired_token = jwt.encode(
        {
            "sub": "00000000-0000-0000-0000-000000000001",
            "exp": datetime.now(timezone.utc) - timedelta(minutes=1),
        },
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM,
    )

    headers = {
        "Authorization": f"Bearer {expired_token}"
    }

    response = client.get(
        "/analytics/summary",
        headers=headers
    )

    assert response.status_code == 401

def test_token_without_subject_rejected():
    token = jwt.encode(
        {
            "exp": datetime.now(timezone.utc) + timedelta(minutes=5)
        },
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM,
    )

    headers = {
        "Authorization": f"Bearer {token}"
    }

    response = client.get(
        "/analytics/summary",
        headers=headers
    )

    assert response.status_code == 401

def test_invalid_user_id_in_token_rejected():
    token = jwt.encode(
        {
            "sub": "not-a-valid-uuid",
            "exp": datetime.now(timezone.utc) + timedelta(minutes=5),
        },
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM,
    )

    headers = {
        "Authorization": f"Bearer {token}"
    }

    response = client.get(
        "/analytics/summary",
        headers=headers
    )

    assert response.status_code == 401

def test_token_without_expiration_rejected():
    token = jwt.encode(
        {
            "sub": "00000000-0000-0000-0000-000000000001"
        },
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM,
    )

    headers = {
        "Authorization": f"Bearer {token}"
    }

    response = client.get(
        "/analytics/summary",
        headers=headers
    )

    assert response.status_code == 401

def test_passwordless_user_login_rejected():
    mock_db = MagicMock()

    passwordless_user = MagicMock()
    passwordless_user.password_hash = None

    mock_db.query.return_value.filter.return_value.first.return_value = passwordless_user

    app.dependency_overrides[get_db] = lambda: mock_db

    try:
        response = client.post(
            "/auth/login",
            json={
                "email": "passwordless@example.com",
                "password": "TestPassword123"
            }
        )

        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid email or password"

    finally:
        app.dependency_overrides.clear()

def test_duplicate_registration_rejected():
    mock_db = MagicMock()

    existing_user = MagicMock()
    existing_user.email = "existing@example.com"

    mock_db.query.return_value.filter.return_value.first.return_value = existing_user

    app.dependency_overrides[get_db] = lambda: mock_db

    try:
        response = client.post(
            "/auth/register",
            json={
                "email": "existing@example.com",
                "password": "TestPassword123"
            }
        )

        assert response.status_code == 409
        assert response.json()["detail"] == "Email is already registered"

    finally:
        app.dependency_overrides.clear()

def test_registration_integrity_error_rollback():
    mock_db = MagicMock()

    # Simulate email not existing during the initial check
    mock_db.query.return_value.filter.return_value.first.return_value = None

    # Simulate a database duplicate-key failure during commit
    mock_db.commit.side_effect = IntegrityError(
        "INSERT",
        {},
        Exception("duplicate key")
    )

    app.dependency_overrides[get_db] = lambda: mock_db

    try:
        response = client.post(
            "/auth/register",
            json={
                "email": "race@example.com",
                "password": "TestPassword123"
            }
        )

        assert response.status_code == 409
        assert response.json()["detail"] == "Email is already registered"
        mock_db.rollback.assert_called_once()

    finally:
        app.dependency_overrides.clear()

def test_registration_rejects_whitespace_password():
    response = client.post(
        "/auth/register",
        json={
            "email": "whitespace@example.com",
            "password": "        "
        }
    )

    assert response.status_code == 422

def test_registration_rejects_short_password():
    response = client.post(
        "/auth/register",
        json={
            "email": "short@example.com",
            "password": "1234567"
        }
    )

    assert response.status_code == 422


def test_registration_rejects_long_password():
    response = client.post(
        "/auth/register",
        json={
            "email": "long@example.com",
            "password": "A" * 129
        }
    )

    assert response.status_code == 422

def test_registration_rejects_invalid_email():
    response = client.post(
        "/auth/register",
        json={
            "email": "not-an-email",
            "password": "SecurePass123"
        }
    )

    assert response.status_code == 422

def test_login_rejects_empty_password():
    response = client.post(
        "/auth/login",
        json={
            "email": "test@example.com",
            "password": ""
        }
    )

    assert response.status_code == 422

def test_global_exception_handler_hides_internal_details():
    scope = {
        "type": "http",
        "method": "GET",
        "path": "/test",
        "headers": [],
        "query_string": b"",
        "server": ("testserver", 80),
        "client": ("testclient", 50000),
        "scheme": "http",
    }

    request = Request(scope)
    sensitive_error = RuntimeError("Database password leaked")

    response = asyncio.run(
        global_exception_handler(request, sensitive_error)
    )

    assert response.status_code == 500

    response_body = json.loads(response.body)

    assert response_body["detail"] == "Internal server error. Please try again later."
    assert "Database password leaked" not in response.body.decode()

def test_transaction_rejects_blank_description():
    with pytest.raises(ValidationError):
        TransactionCreate(
            transaction_date="2026-11-23",
            description="   ",
            amount=100,
            transaction_type="expense",
        )


def test_transaction_rejects_blank_category():
    with pytest.raises(ValidationError):
        TransactionCreate(
            transaction_date="2026-11-23",
            description="Groceries",
            amount=100,
            transaction_type="expense",
            category="   ",
        )


def test_transaction_rejects_invalid_currency():
    with pytest.raises(ValidationError):
        TransactionCreate(
            transaction_date="2026-11-23",
            description="Groceries",
            amount=100,
            transaction_type="expense",
            currency="123",
        )


def test_transaction_rejects_invalid_transaction_type():
    with pytest.raises(ValidationError):
        TransactionCreate(
            transaction_date="2026-11-23",
            description="Groceries",
            amount=100,
            transaction_type="transfer",
        )

def test_transaction_commit_failure_rolls_back():
    db = MagicMock()
    db.commit.side_effect = SQLAlchemyError("Database failure")

    user = MagicMock()
    user.id = "test-user-id"

    transaction_data = TransactionCreate(
        transaction_date="2026-11-23",
        description="Test transaction",
        amount=100,
        transaction_type="expense",
    )

    with pytest.raises(HTTPException) as exc:
        create_transaction(
            transaction_data=transaction_data,
            db=db,
            current_user=user,
        )

    assert exc.value.status_code == 500
    db.rollback.assert_called_once()
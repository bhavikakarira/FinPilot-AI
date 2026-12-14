from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.schemas.auth import LoginRequest, LoginResponse
from app.services.security import verify_password, create_access_token
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import RegisterRequest, RegisterResponse
from app.services.security import hash_password
from sqlalchemy.exc import IntegrityError
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from fastapi import Request
from app.core.limiter import limiter



router = APIRouter(prefix="/auth", tags=["Authentication"])



@router.post("/register", response_model=RegisterResponse)
def register_user(
    request: RegisterRequest,
    db: Session = Depends(get_db)
):
    # Check if email already exists
    existing_user = db.query(User).filter(
        User.email == request.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email is already registered"
        )

    # Hash the password
    hashed_password = hash_password(request.password)

    # Create new user
    new_user = User(
        email=request.email,
        password_hash=hashed_password
    )

    db.add(new_user)

    try:
        db.commit()
        db.refresh(new_user)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Email is already registered"
        )

    return RegisterResponse(
        id=str(new_user.id),
        email=new_user.email,
        message="User registered successfully"
    )

@router.post("/login", response_model=LoginResponse)
@limiter.limit("5/minute")
def login_user(
    request: Request,
    login_data: LoginRequest,
    db: Session = Depends(get_db)
):
    # Find user by email
    user = db.query(User).filter(
        User.email ==login_data.email
    ).first()
    if not user or not user.password_hash:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password")

    # Verify password
    if not verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Generate JWT token
    access_token = create_access_token(
    data={
        "sub": str(user.id),
        "email": user.email
    })

    return LoginResponse(
        message="Login successful",
        access_token=access_token,
        token_type="bearer"
    )
import uuid
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from src.database import get_db
from src.models.user import User
from src.schemas.user import UserCreate, UserLogin, AuthResponse, UserResponse
from src.core.security import verify_password, get_password_hash, create_access_token

router = APIRouter()

@router.post("/register", response_model=AuthResponse)
async def register(user_in: UserCreate, db: AsyncSession = Depends(get_db)) -> Any:
    """
    Register a new user.
    """
    # Check if username or email already exists
    result = await db.execute(select(User).where((User.username == user_in.username) | (User.email == user_in.email)))
    user = result.scalars().first()
    if user:
        raise HTTPException(
            status_code=400,
            detail="The user with this username or email already exists in the system.",
        )
    
    # Create new user
    new_user_id = str(uuid.uuid4())
    hashed_pwd = get_password_hash(user_in.password)
    
    new_user = User(
        id=new_user_id,
        username=user_in.username,
        email=user_in.email,
        hashed_password=hashed_pwd,
        first_name=user_in.first_name,
        last_name=user_in.last_name,
    )
    
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    
    # Generate token
    access_token = create_access_token(subject=new_user.id)
    
    return {
        "access_token": access_token,
        "user": new_user
    }


@router.post("/login", response_model=AuthResponse)
async def login(login_in: UserLogin, db: AsyncSession = Depends(get_db)) -> Any:
    """
    Login user via username and password.
    """
    result = await db.execute(select(User).where(User.username == login_in.username))
    user = result.scalars().first()
    
    if not user or not verify_password(login_in.password, user.hashed_password):
        raise HTTPException(
            status_code=401,
            detail="Incorrect username or password",
        )
        
    # Generate token
    access_token = create_access_token(subject=user.id)
    
    return {
        "access_token": access_token,
        "user": user
    }

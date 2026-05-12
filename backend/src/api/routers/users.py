from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, func
from sqlalchemy.orm import joinedload
from typing import Any, List
from src.database import get_db
from src.models.user import User
from src.models.shelf import Shelf
from src.schemas.user import UserResponse, UserUpdate, UserStatsResponse
from src.api.deps import get_current_user
import uuid

router = APIRouter()

@router.get("/me", response_model=UserResponse)
async def read_user_me(
    current_user: User = Depends(get_current_user)
) -> Any:
    """
    Get current user.
    """
    return current_user

@router.patch("/me", response_model=UserResponse)
async def update_user_me(
    user_in: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    """
    Update current user profile.
    """
    update_data = user_in.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        setattr(current_user, field, value)
        
    db.add(current_user)
    await db.commit()
    await db.refresh(current_user)
    
    return current_user

@router.get("/search", response_model=List[UserResponse])
async def search_users(
    q: str = Query(..., min_length=2),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    """
    Search users by username, first name, or last name.
    Excludes the current user from results.
    """
    stmt = select(User).where(
        (User.id != current_user.id) &
        (
            User.username.ilike(f"%{q}%") |
            User.first_name.ilike(f"%{q}%") |
            User.last_name.ilike(f"%{q}%")
        )
    ).limit(20)
    
    result = await db.execute(stmt)
    return result.scalars().all()

@router.get("/me/stats", response_model=UserStatsResponse)
async def get_user_stats(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    """
    Get reading stats for current user.
    """
    # Fetch all shelves
    stmt = select(Shelf).options(joinedload(Shelf.book)).where(Shelf.user_id == current_user.id)
    result = await db.execute(stmt)
    shelves = result.scalars().all()
    
    read_count = 0
    reading_count = 0
    wishlist_count = 0
    total_pages = 0
    total_rating = 0
    rated_books = 0
    
    for shelf in shelves:
        if shelf.shelf_type == 'read':
            read_count += 1
            if shelf.book and shelf.book.page_count:
                total_pages += shelf.book.page_count
            if shelf.book and shelf.book.rating:
                total_rating += shelf.book.rating
                rated_books += 1
        elif shelf.shelf_type == 'reading':
            reading_count += 1
        elif shelf.shelf_type == 'wishlist':
            wishlist_count += 1
            
    avg_rating = round(total_rating / rated_books, 1) if rated_books > 0 else 0.0
    
    return {
        "read_count": read_count,
        "reading_count": reading_count,
        "wishlist_count": wishlist_count,
        "total_pages_read": total_pages,
        "average_rating": avg_rating,
        "reading_streak_days": 12 # Mocking for now, would require a reading log
    }

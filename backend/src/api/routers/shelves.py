from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import joinedload
from typing import Any, List
from src.database import get_db
from src.models.shelf import Shelf
from src.models.user import User
from src.schemas.shelf import ShelfResponse, ShelfCreate, ShelfUpdate
from src.api.deps import get_current_user
import uuid
from datetime import datetime, timezone

router = APIRouter()

@router.get("/", response_model=List[ShelfResponse])
async def get_user_shelves(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    """
    Get all shelves for the current user, joined with Book details.
    """
    stmt = (
        select(Shelf)
        .options(joinedload(Shelf.book))
        .where(Shelf.user_id == current_user.id)
    )
    result = await db.execute(stmt)
    return result.scalars().all()

@router.post("/", response_model=ShelfResponse)
async def add_to_shelf(
    shelf_in: ShelfCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    """
    Add a book to a user's shelf.
    """
    # Check if existing exactly the same
    existing = await db.execute(
        select(Shelf).where(
            (Shelf.user_id == current_user.id) & 
            (Shelf.book_id == shelf_in.book_id)
        )
    )
    db_shelf = existing.scalars().first()
    
    if db_shelf:
        # Instead of failing, just update the shelf type
        db_shelf.shelf_type = shelf_in.shelf_type
        if shelf_in.shelf_type == "read":
            db_shelf.finished_at = datetime.now(timezone.utc)
    else:
        db_shelf = Shelf(
            id=str(uuid.uuid4()),
            user_id=current_user.id,
            book_id=shelf_in.book_id,
            shelf_type=shelf_in.shelf_type,
            finished_at=datetime.now(timezone.utc) if shelf_in.shelf_type == "read" else None
        )
        db.add(db_shelf)
        
    await db.commit()
    # load with book
    result = await db.execute(select(Shelf).options(joinedload(Shelf.book)).where(Shelf.id == db_shelf.id))
    return result.scalars().first()

@router.put("/{shelf_id}", response_model=ShelfResponse)
async def update_shelf(
    shelf_id: str,
    shelf_in: ShelfUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    """
    Move a book to a different shelf.
    """
    result = await db.execute(select(Shelf).where((Shelf.id == shelf_id) & (Shelf.user_id == current_user.id)))
    db_shelf = result.scalars().first()
    
    if not db_shelf:
        raise HTTPException(status_code=404, detail="Shelf record not found")
        
    db_shelf.shelf_type = shelf_in.shelf_type
    if shelf_in.shelf_type == "read" and not db_shelf.finished_at:
        db_shelf.finished_at = datetime.now(timezone.utc)
        
    await db.commit()
    result = await db.execute(select(Shelf).options(joinedload(Shelf.book)).where(Shelf.id == db_shelf.id))
    return result.scalars().first()

@router.delete("/{shelf_id}")
async def remove_from_shelf(
    shelf_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    """
    Remove a book from shelves entirely.
    """
    result = await db.execute(select(Shelf).where((Shelf.id == shelf_id) & (Shelf.user_id == current_user.id)))
    db_shelf = result.scalars().first()
    
    if not db_shelf:
        raise HTTPException(status_code=404, detail="Shelf record not found")
        
    await db.delete(db_shelf)
    await db.commit()
    return {"message": "Success"}

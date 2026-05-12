from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Any
from src.database import get_db
from src.models.book import Book
from src.schemas.book import BookResponse, BookListResponse, ExternalSearchResponse
from src.services.book_fetch_service import book_fetch_service
import uuid

router = APIRouter()


@router.get("/", response_model=BookListResponse)
async def get_books(
    db: AsyncSession = Depends(get_db),
    skip: int = 0,
    limit: int = 50,
    genre: str | None = None,
    search: str | None = None
) -> Any:
    """
    Retrieve books from the local database with optional filtering.
    """
    stmt = select(Book)
    count_stmt = select(func.count()).select_from(Book)
    
    if genre:
        stmt = stmt.where(Book.genre == genre)
        count_stmt = count_stmt.where(Book.genre == genre)
        
    if search:
        search_filter = Book.title.ilike(f"%{search}%") | Book.author.ilike(f"%{search}%")
        stmt = stmt.where(search_filter)
        count_stmt = count_stmt.where(search_filter)
        
    stmt = stmt.offset(skip).limit(limit)
    
    books_result = await db.execute(stmt)
    total_result = await db.execute(count_stmt)
    
    return {
        "items": books_result.scalars().all(),
        "total": total_result.scalar_one()
    }


@router.get("/search/external", response_model=list[BookResponse])
async def search_external(
    q: str = Query(..., min_length=2, description="Search query"),
    lang: str = Query("tr", description="Language filter (ISO 639-1)"),
    max_results: int = Query(20, ge=1, le=40),
    db: AsyncSession = Depends(get_db),
) -> Any:
    """
    Search for books via Google Books API + Open Library fallback.
    Results are automatically cached in PostgreSQL.

    Flow:
    1. Check local DB cache first
    2. If not enough results, fetch from Google Books API
    3. Fallback to Open Library for missing data
    4. Cache all new results in PostgreSQL
    5. Return merged results
    """
    books = await book_fetch_service.search(q, db, language=lang, max_results=max_results)
    return books


@router.get("/lookup/isbn/{isbn}", response_model=BookResponse)
async def lookup_by_isbn(
    isbn: str,
    db: AsyncSession = Depends(get_db),
) -> Any:
    """
    Look up a specific book by ISBN (10 or 13).
    Checks cache first, then Google Books, then Open Library.
    """
    book = await book_fetch_service.get_by_isbn(isbn, db)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found for this ISBN")
    return book


@router.post("/{book_id}/enrich", response_model=BookResponse)
async def enrich_book(
    book_id: str,
    db: AsyncSession = Depends(get_db),
) -> Any:
    """
    Enrich an existing book with additional data from Open Library.
    Fills missing ISBN, page count, cover URL, etc.
    """
    result = await db.execute(select(Book).where(Book.id == book_id))
    book = result.scalars().first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")

    enriched = await book_fetch_service.enrich_book(book, db)
    return enriched


@router.get("/{book_id}", response_model=BookResponse)
async def get_book(book_id: str, db: AsyncSession = Depends(get_db)) -> Any:
    """
    Get a specific book by ID.
    """
    result = await db.execute(select(Book).where(Book.id == book_id))
    book = result.scalars().first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book

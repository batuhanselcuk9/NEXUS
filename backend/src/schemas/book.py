from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime

def to_camel(string: str) -> str:
    parts = string.split('_')
    return parts[0] + ''.join(word.capitalize() for word in parts[1:])

class BookBase(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )

    title: str
    author: str
    genre: str
    description: str
    cover_url: Optional[str] = None
    isbn: Optional[str] = None
    isbn_13: Optional[str] = None
    page_count: int = 0
    published_year: int = 0
    rating: float = 0.0
    rating_count: int = 0
    language: Optional[str] = "tr"
    source: Optional[str] = "manual"

class BookCreate(BookBase):
    pass

class BookResponse(BookBase):
    id: str
    created_at: datetime
    google_books_id: Optional[str] = None
    open_library_key: Optional[str] = None

class BookListResponse(BaseModel):
    items: list[BookResponse]
    total: int

class ExternalSearchResponse(BaseModel):
    """Response for external book search results."""
    results: list[BookResponse]
    cached_count: int
    fetched_count: int

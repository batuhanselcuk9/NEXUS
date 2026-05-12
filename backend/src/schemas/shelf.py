from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime
from src.schemas.book import BookResponse

def to_camel(string: str) -> str:
    parts = string.split('_')
    return parts[0] + ''.join(word.capitalize() for word in parts[1:])

class ShelfBase(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )

    book_id: str
    shelf_type: str  # "read", "reading", "wishlist"
    
class ShelfCreate(ShelfBase):
    pass

class ShelfUpdate(BaseModel):
    shelf_type: str

class ShelfResponse(ShelfBase):
    id: str
    user_id: str
    added_at: datetime
    finished_at: Optional[datetime] = None
    book: Optional[BookResponse] = None

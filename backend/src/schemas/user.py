from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional
from datetime import datetime

def to_camel(string: str) -> str:
    parts = string.split('_')
    return parts[0] + ''.join(word.capitalize() for word in parts[1:])

class UserBase(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )
    
    username: str
    email: EmailStr
    first_name: str
    last_name: str
    avatar_url: Optional[str] = None
    preferred_persona: str = "bookworm"
    preferred_locale: str = "tr"

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    preferred_persona: Optional[str] = None
    preferred_locale: Optional[str] = None

class UserStatsResponse(BaseModel):
    read_count: int
    reading_count: int
    wishlist_count: int
    total_pages_read: int
    average_rating: float
    reading_streak_days: int

class UserResponse(UserBase):
    id: str
    created_at: datetime

class Token(BaseModel):
    access_token: str
    token_type: str
    
class AuthResponse(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )
    
    access_token: str
    user: UserResponse

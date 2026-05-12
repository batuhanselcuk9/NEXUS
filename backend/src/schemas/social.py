from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime

def to_camel(string: str) -> str:
    parts = string.split('_')
    return parts[0] + ''.join(word.capitalize() for word in parts[1:])

# ── ChatRoom Schemas ──────────────────────────────────────────────

class ChatRoomBase(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )
    book_id: str
    name: str
    description: Optional[str] = None

class ChatRoomCreate(ChatRoomBase):
    pass

class ChatRoomResponse(ChatRoomBase):
    id: str
    created_at: datetime


# ── Message Schemas ───────────────────────────────────────────────

class MessageBase(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )
    content: str

class MessageCreate(MessageBase):
    room_id: str

class MessageResponse(MessageBase):
    id: str
    room_id: str
    user_id: str
    is_system: bool
    created_at: datetime
    # Flattened user info for the frontend
    username: Optional[str] = None
    avatar_url: Optional[str] = None


# ── Friendship Schemas ────────────────────────────────────────────

class FriendshipBase(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        alias_generator=to_camel,
        populate_by_name=True,
    )

class FriendRequestCreate(FriendshipBase):
    addressee_id: str

class FriendshipResponse(FriendshipBase):
    id: str
    requester_id: str
    addressee_id: str
    status: str  # "pending" | "accepted" | "rejected"
    created_at: datetime
    updated_at: Optional[datetime] = None
    # Flattened user info
    requester_username: Optional[str] = None
    requester_avatar: Optional[str] = None
    addressee_username: Optional[str] = None
    addressee_avatar: Optional[str] = None

class FriendshipUpdate(BaseModel):
    status: str  # "accepted" | "rejected"

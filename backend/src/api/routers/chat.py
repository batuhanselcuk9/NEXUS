import uuid
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from sqlalchemy.orm import selectinload
from src.database import get_db
from src.models.user import User
from src.models.social import ChatRoom, Message
from src.schemas.social import (
    ChatRoomCreate, ChatRoomResponse,
    MessageCreate, MessageResponse,
)
from src.core.deps import get_current_user

router = APIRouter()


# ── ChatRoom Endpoints ────────────────────────────────────────────

@router.get("/rooms", response_model=list[ChatRoomResponse])
async def list_rooms(db: AsyncSession = Depends(get_db)) -> Any:
    """List all chat rooms."""
    result = await db.execute(select(ChatRoom).order_by(ChatRoom.created_at.desc()))
    return result.scalars().all()


@router.get("/rooms/{room_id}", response_model=ChatRoomResponse)
async def get_room(room_id: str, db: AsyncSession = Depends(get_db)) -> Any:
    """Get a single chat room by ID."""
    result = await db.execute(select(ChatRoom).where(ChatRoom.id == room_id))
    room = result.scalars().first()
    if not room:
        raise HTTPException(status_code=404, detail="Chat room not found")
    return room


@router.post("/rooms", response_model=ChatRoomResponse, status_code=201)
async def create_room(
    room_in: ChatRoomCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    """Create a new chat room for a book."""
    # Check if a room already exists for this book
    existing = await db.execute(select(ChatRoom).where(ChatRoom.book_id == room_in.book_id))
    if existing.scalars().first():
        raise HTTPException(status_code=400, detail="A chat room already exists for this book")

    new_room = ChatRoom(
        id=str(uuid.uuid4()),
        book_id=room_in.book_id,
        name=room_in.name,
        description=room_in.description,
    )
    db.add(new_room)
    await db.commit()
    await db.refresh(new_room)
    return new_room


# ── Message Endpoints ─────────────────────────────────────────────

@router.get("/rooms/{room_id}/messages", response_model=list[MessageResponse])
async def get_room_messages(
    room_id: str,
    limit: int = Query(50, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
) -> Any:
    """
    Get persistent message history for a chat room.
    Returns messages newest-first, paginated.
    """
    result = await db.execute(
        select(Message)
        .where(Message.room_id == room_id)
        .options(selectinload(Message.user))
        .order_by(Message.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    messages = result.scalars().all()

    # Build response with flattened user info
    response = []
    for msg in reversed(messages):  # Return in chronological order
        response.append(MessageResponse(
            id=msg.id,
            room_id=msg.room_id,
            user_id=msg.user_id,
            content=msg.content,
            is_system=msg.is_system,
            created_at=msg.created_at,
            username=msg.user.username if msg.user else None,
            avatar_url=msg.user.avatar_url if msg.user else None,
        ))
    return response


@router.post("/rooms/{room_id}/messages", response_model=MessageResponse, status_code=201)
async def create_message(
    room_id: str,
    msg_in: MessageCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    """
    Persist a new message to the database.
    This is called alongside the Socket.io real-time broadcast.
    """
    # Verify room exists
    room_result = await db.execute(select(ChatRoom).where(ChatRoom.id == room_id))
    if not room_result.scalars().first():
        raise HTTPException(status_code=404, detail="Chat room not found")

    new_msg = Message(
        id=str(uuid.uuid4()),
        room_id=room_id,
        user_id=current_user.id,
        content=msg_in.content,
        is_system=False,
    )
    db.add(new_msg)
    await db.commit()
    await db.refresh(new_msg)

    return MessageResponse(
        id=new_msg.id,
        room_id=new_msg.room_id,
        user_id=new_msg.user_id,
        content=new_msg.content,
        is_system=new_msg.is_system,
        created_at=new_msg.created_at,
        username=current_user.username,
        avatar_url=current_user.avatar_url,
    )

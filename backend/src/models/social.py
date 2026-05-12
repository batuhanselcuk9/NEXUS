from sqlalchemy import String, Text, ForeignKey, DateTime, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from datetime import datetime
from src.models.base import Base


class ChatRoom(Base):
    """
    A discussion room tied to a specific book.
    Each book can have exactly one chat room.
    """
    id: Mapped[str] = mapped_column(String, primary_key=True, index=True)
    book_id: Mapped[str] = mapped_column(
        String, ForeignKey("book.id", ondelete="CASCADE"), unique=True, index=True, nullable=False
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    book = relationship("Book", back_populates="chat_room")
    messages = relationship("Message", back_populates="room", cascade="all, delete-orphan")


class Message(Base):
    """
    A single chat message sent by a user inside a chat room.
    Persists the real-time socket messages to the database.
    """
    id: Mapped[str] = mapped_column(String, primary_key=True, index=True)
    room_id: Mapped[str] = mapped_column(
        String, ForeignKey("chatroom.id", ondelete="CASCADE"), index=True, nullable=False
    )
    user_id: Mapped[str] = mapped_column(
        String, ForeignKey("user.id", ondelete="CASCADE"), index=True, nullable=False
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    is_system: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    room = relationship("ChatRoom", back_populates="messages")
    user = relationship("User", back_populates="messages")


class Friendship(Base):
    """
    Represents a directional friend request between two users.
    status: 'pending' | 'accepted' | 'rejected'
    """
    id: Mapped[str] = mapped_column(String, primary_key=True, index=True)
    requester_id: Mapped[str] = mapped_column(
        String, ForeignKey("user.id", ondelete="CASCADE"), index=True, nullable=False
    )
    addressee_id: Mapped[str] = mapped_column(
        String, ForeignKey("user.id", ondelete="CASCADE"), index=True, nullable=False
    )
    status: Mapped[str] = mapped_column(String, default="pending", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), onupdate=func.now(), nullable=True)

    # Relationships
    requester = relationship("User", foreign_keys=[requester_id], back_populates="sent_requests")
    addressee = relationship("User", foreign_keys=[addressee_id], back_populates="received_requests")

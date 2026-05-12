from sqlalchemy import String, Integer, Float, Text, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from datetime import datetime
from pgvector.sqlalchemy import Vector
from src.models.base import Base

class Book(Base):
    id: Mapped[str] = mapped_column(String, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String, index=True, nullable=False)
    author: Mapped[str] = mapped_column(String, index=True, nullable=False)
    genre: Mapped[str] = mapped_column(String, index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    cover_url: Mapped[str | None] = mapped_column(String, nullable=True)
    isbn: Mapped[str | None] = mapped_column(String, nullable=True, index=True)
    page_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    published_year: Mapped[int] = mapped_column(Integer, nullable=False)
    rating: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    rating_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    # ── External source tracking ────────────────────────────
    # Where this book was originally fetched from
    source: Mapped[str | None] = mapped_column(String, nullable=True, default="manual")
    # Google Books volume ID (e.g. "zyTCAlFPjgYC") for deduplication
    google_books_id: Mapped[str | None] = mapped_column(String, nullable=True, unique=True, index=True)
    # Open Library key (e.g. "/works/OL45883W") for deduplication
    open_library_key: Mapped[str | None] = mapped_column(String, nullable=True, unique=True, index=True)
    # ISBN-13 for cross-API matching
    isbn_13: Mapped[str | None] = mapped_column(String, nullable=True, index=True)
    # Language of the book
    language: Mapped[str | None] = mapped_column(String, nullable=True, default="tr")
    # When external data was last fetched (for cache invalidation)
    last_fetched: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Support for AI Librarian semantic searching. Using 768 dims for Gemini `models/text-embedding-004`.
    embedding: Mapped[list[float] | None] = mapped_column(Vector(768), nullable=True)
    
    shelves = relationship("Shelf", back_populates="book", cascade="all, delete-orphan")
    chat_room = relationship("ChatRoom", back_populates="book", uselist=False, cascade="all, delete-orphan")

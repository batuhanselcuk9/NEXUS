from sqlalchemy import String, ForeignKey, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from datetime import datetime
from src.models.base import Base

class Shelf(Base):
    id: Mapped[str] = mapped_column(String, primary_key=True, index=True)
    user_id: Mapped[str] = mapped_column(String, ForeignKey("user.id", ondelete="CASCADE"), index=True, nullable=False)
    book_id: Mapped[str] = mapped_column(String, ForeignKey("book.id", ondelete="CASCADE"), index=True, nullable=False)
    
    # enum-like column: 'read', 'reading', 'wishlist'
    shelf_type: Mapped[str] = mapped_column(String, index=True, nullable=False)
    
    added_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    
    # Relationships
    user = relationship("User", back_populates="shelves")
    book = relationship("Book", back_populates="shelves")

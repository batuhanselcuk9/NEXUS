"""
Seed script to create a ChatRoom for every book that doesn't have one yet.
Run: python -m src.scripts.seed_rooms
"""
import asyncio
import uuid
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from src.database import AsyncSessionLocal
from src.models.user import User
from src.models.book import Book
from src.models.shelf import Shelf
from src.models.social import ChatRoom, Message, Friendship
from sqlalchemy import select
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


async def seed_rooms():
    async with AsyncSessionLocal() as db:
        # Get all books
        result = await db.execute(select(Book))
        books = result.scalars().all()

        if not books:
            logger.info("No books in database. Run the book seeder first.")
            return

        created = 0
        for book in books:
            # Check if room already exists
            existing = await db.execute(
                select(ChatRoom).where(ChatRoom.book_id == book.id)
            )
            if existing.scalars().first():
                continue

            room = ChatRoom(
                id=str(uuid.uuid4()),
                book_id=book.id,
                name=f"{book.title} Kitap Kulubu",
                description=f"{book.title} ({book.author}) hakkinda sohbet odasidir.",
            )
            db.add(room)
            created += 1
            logger.info(f"Created room: {room.name}")

        await db.commit()
        logger.info(f"Done! Created {created} new chat rooms. ({len(books) - created} already existed)")


if __name__ == "__main__":
    import selectors
    asyncio.run(seed_rooms(), loop_factory=asyncio.SelectorEventLoop)

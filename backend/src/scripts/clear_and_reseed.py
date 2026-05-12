"""
Clear all book-related data from the database and re-seed.

Usage:
    python -m src.scripts.clear_and_reseed
"""

import asyncio
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from src.database import AsyncSessionLocal
from sqlalchemy import text
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


async def clear_books():
    logger.info("🗑️  Clearing all book-related data...")
    async with AsyncSessionLocal() as db:
        await db.execute(text("DELETE FROM message"))
        await db.execute(text("DELETE FROM chatroom"))
        await db.execute(text("DELETE FROM shelf"))
        await db.execute(text("DELETE FROM book"))
        await db.commit()
    logger.info("   ✅ All book data cleared.")


async def main():
    await clear_books()

    # Now run seeder
    from src.scripts.seed import seed_books
    await seed_books()

    # Then seed chat rooms
    from src.scripts.seed_rooms import seed_rooms
    await seed_rooms()


if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(main())

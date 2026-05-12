"""
Smart Book Seeder — Fetches real book data from Google Books API + Open Library.
Replaces hardcoded mock data with actual metadata, covers, and ISBNs.

Usage:
    python -m src.scripts.seed
"""

import asyncio
import sys
import os
import logging

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from src.database import AsyncSessionLocal
from src.models.book import Book
from src.models.shelf import Shelf
from src.models.user import User
from src.models.social import ChatRoom, Message, Friendship
from src.services.book_fetch_service import book_fetch_service
from sqlalchemy import select, func

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ──────────────────────────────────────────────────────────
# Curated book list — titles & authors we want in our catalog.
# The API will fetch real covers, descriptions, ISBNs, etc.
# ──────────────────────────────────────────────────────────
CURATED_BOOKS = [
    # Turkish Literature
    {"query": "Tutunamayanlar Oğuz Atay", "genre": "turkish-literature"},
    {"query": "Kürk Mantolu Madonna Sabahattin Ali", "genre": "romance"},
    {"query": "İnce Memed Yaşar Kemal", "genre": "turkish-literature"},
    {"query": "Saatleri Ayarlama Enstitüsü Tanpınar", "genre": "turkish-literature"},
    {"query": "İstanbul Hatıralar ve Şehir Orhan Pamuk", "genre": "biography"},

    # World Classics
    {"query": "1984 George Orwell", "genre": "dystopia"},
    {"query": "Suç ve Ceza Dostoyevski", "genre": "classic"},
    {"query": "Küçük Prens Saint-Exupéry", "genre": "fiction"},
    {"query": "Bülbülü Öldürmek Harper Lee", "genre": "classic"},
    {"query": "Savaş ve Barış Tolstoy", "genre": "classic"},

    # Science Fiction & Fantasy
    {"query": "Dune Frank Herbert", "genre": "science-fiction"},
    {"query": "Yüzüklerin Efendisi Tolkien", "genre": "fantasy"},
    {"query": "Fahrenheit 451 Ray Bradbury", "genre": "dystopia"},
    {"query": "Cesur Yeni Dünya Aldous Huxley", "genre": "dystopia"},

    # Non-Fiction & Science
    {"query": "Sapiens Yuval Noah Harari", "genre": "non-fiction"},
    {"query": "Kozmos Carl Sagan", "genre": "science"},
    {"query": "Atomik Alışkanlıklar James Clear", "genre": "self-help"},

    # Mystery & Adventure
    {"query": "Sherlock Holmes Arthur Conan Doyle", "genre": "mystery"},
    {"query": "Simyacı Paulo Coelho", "genre": "fiction"},
    {"query": "Beyaz Diş Jack London", "genre": "adventure"},
]


async def seed_books():
    """Fetch real book data from APIs and seed the database."""
    logger.info("🚀 Starting smart book seeder...")
    logger.info(f"   Will fetch data for {len(CURATED_BOOKS)} curated books")

    async with AsyncSessionLocal() as db:
        # Check how many books we already have
        count_result = await db.execute(select(func.count()).select_from(Book))
        existing_count = count_result.scalar_one()

        if existing_count >= len(CURATED_BOOKS):
            logger.info(f"   Database already has {existing_count} books. Skipping seed.")
            logger.info("   To re-seed, clear the book table first.")
            return

        logger.info(f"   Found {existing_count} existing books. Fetching remaining...")

        success_count = 0
        skip_count = 0
        fail_count = 0

        for entry in CURATED_BOOKS:
            query = entry["query"]
            forced_genre = entry["genre"]

            try:
                # Search via the service (auto-caches in PostgreSQL)
                results = await book_fetch_service.search(
                    query=query,
                    db=db,
                    language="tr",
                    max_results=1,
                )

                if results:
                    book = results[0]
                    # Override genre with our curated classification
                    if book.genre != forced_genre:
                        book.genre = forced_genre
                        await db.commit()

                    logger.info(f"   ✅ {book.title} — {book.author} [{book.source}]")
                    if book.cover_url:
                        logger.info(f"      📷 Cover: {book.cover_url[:80]}...")
                    success_count += 1
                else:
                    logger.warning(f"   ⚠️  No results for: {query}")
                    fail_count += 1

            except Exception as e:
                logger.error(f"   ❌ Error fetching '{query}': {e}")
                fail_count += 1

        logger.info(f"\n📊 Seed Summary:")
        logger.info(f"   ✅ Success: {success_count}")
        logger.info(f"   ⏭️  Skipped: {skip_count}")
        logger.info(f"   ❌ Failed:  {fail_count}")

        # Final count
        count_result = await db.execute(select(func.count()).select_from(Book))
        total = count_result.scalar_one()
        logger.info(f"   📚 Total books in database: {total}")

    await book_fetch_service.close()


if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(seed_books())

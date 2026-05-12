import asyncio
import sys
import os

# Add the backend directory to Python path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from src.database import AsyncSessionLocal
from src.models.user import User
from src.models.book import Book
from src.models.shelf import Shelf
from src.core.config import settings
from sqlalchemy import select
from langchain_google_genai import GoogleGenerativeAIEmbeddings
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def generate_embeddings():
    if not settings.GEMINI_API_KEY:
        logger.error("GEMINI_API_KEY is not set in environment. Cannot generate embeddings.")
        return

    logger.info("Initializing Google Generative AI Embeddings...")
    embeddings = GoogleGenerativeAIEmbeddings(
        model="models/gemini-embedding-001",
        google_api_key=settings.GEMINI_API_KEY
    )

    async with AsyncSessionLocal() as db:
        # Fetch books that don't have embeddings
        stmt = select(Book).where(Book.embedding.is_(None))
        result = await db.execute(stmt)
        books = result.scalars().all()

        if not books:
            logger.info("No books found without embeddings. Everything is up to date!")
            return

        logger.info(f"Found {len(books)} books needing embeddings. Processing...")

        for idx, book in enumerate(books, 1):
            # Combine relevant info for the AI to "read"
            text_to_embed = f"Title: {book.title}\nAuthor: {book.author}\nGenre: {book.genre}\nDescription: {book.description}"
            
            try:
                logger.info(f"Embedding ({idx}/{len(books)}): {book.title}")
                # Embed synchronously (or use aembed_query if asyncio context allows)
                vector = await embeddings.aembed_query(text_to_embed)
                
                book.embedding = vector
                
                # Sleep to respect Gemini's 15 Requests-Per-Minute limit on Free Tier
                await asyncio.sleep(4.5)
                
            except Exception as e:
                logger.error(f"Failed to embed book '{book.title}': {e}")
                
        # Commit all embeddings to database
        await db.commit()
        logger.info("Successfully updated database with new embeddings!")

if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(generate_embeddings())

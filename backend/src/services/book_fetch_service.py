"""
Book Fetch Service — Google Books API (primary) + Open Library API (fallback)
with PostgreSQL caching to avoid repeated API calls.

Architecture:
    1. Check PostgreSQL cache first
    2. Search Google Books API (high-res covers, ratings)
    3. Fallback to Open Library API (ISBN lookup, extra metadata)
    4. Merge results and cache in PostgreSQL
"""

import httpx
import uuid
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_

from src.models.book import Book
from src.core.config import settings

logger = logging.getLogger(__name__)

# ──────────────────────────────────────────────────────────
# Constants
# ──────────────────────────────────────────────────────────
GOOGLE_BOOKS_API = "https://www.googleapis.com/books/v1/volumes"
OPEN_LIBRARY_SEARCH = "https://openlibrary.org/search.json"
OPEN_LIBRARY_ISBN = "https://openlibrary.org/isbn"
OPEN_LIBRARY_COVERS = "https://covers.openlibrary.org/b"

# Cache TTL — don't re-fetch from external APIs within this window
CACHE_TTL = timedelta(days=30)

# Genre mapping — Google Books uses different category names
GOOGLE_CATEGORY_TO_GENRE = {
    "fiction": "fiction",
    "literary fiction": "fiction",
    "science fiction": "science-fiction",
    "fantasy": "fantasy",
    "mystery": "mystery",
    "mystery & detective": "mystery",
    "romance": "romance",
    "thriller": "thriller",
    "thrillers": "thriller",
    "horror": "horror",
    "biography": "biography",
    "biography & autobiography": "biography",
    "history": "history",
    "philosophy": "philosophy",
    "psychology": "psychology",
    "science": "science",
    "poetry": "poetry",
    "adventure": "adventure",
    "self-help": "self-help",
    "turkish literature": "turkish-literature",
    "dystopia": "dystopia",
    "classic": "classic",
    "classics": "classic",
    "literary collections": "classic",
    "juvenile fiction": "fiction",
    "young adult fiction": "fiction",
    "computers": "science",
    "technology": "science",
    "education": "non-fiction",
    "social science": "non-fiction",
    "political science": "non-fiction",
    "business & economics": "non-fiction",
    "body, mind & spirit": "self-help",
    "religion": "non-fiction",
    "art": "non-fiction",
    "music": "non-fiction",
    "cooking": "non-fiction",
    "travel": "non-fiction",
    "health & fitness": "self-help",
    "sports & recreation": "non-fiction",
    "nature": "science",
    "mathematics": "science",
    "medical": "science",
}


def _classify_genre(categories: list[str] | None) -> str:
    """Map Google Books categories to our genre system."""
    if not categories:
        return "fiction"
    for cat in categories:
        normalized = cat.lower().strip()
        if normalized in GOOGLE_CATEGORY_TO_GENRE:
            return GOOGLE_CATEGORY_TO_GENRE[normalized]
        # Partial match
        for key, genre in GOOGLE_CATEGORY_TO_GENRE.items():
            if key in normalized:
                return genre
    return "fiction"


def _get_best_cover_url(image_links: dict | None, isbn: str | None = None) -> str | None:
    """
    Extract the highest quality cover URL available.
    Google Books trick: replace zoom=1 with zoom=3 for larger images.
    Fallback to Open Library cover if Google has none.
    """
    if image_links:
        # Prefer extraLarge > large > medium > small > thumbnail
        for key in ["extraLarge", "large", "medium", "small", "thumbnail"]:
            if key in image_links:
                url = image_links[key]
                # Upgrade to higher resolution
                url = url.replace("zoom=1", "zoom=3")
                url = url.replace("&edge=curl", "")
                # Force HTTPS
                url = url.replace("http://", "https://")
                return url

    # Fallback: Open Library cover by ISBN
    if isbn:
        return f"{OPEN_LIBRARY_COVERS}/isbn/{isbn}-L.jpg?default=false"

    return None


class BookFetchService:
    """Orchestrates book data fetching with caching."""

    def __init__(self):
        self._client: httpx.AsyncClient | None = None

    @property
    def client(self) -> httpx.AsyncClient:
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(timeout=15.0)
        return self._client

    async def close(self):
        if self._client and not self._client.is_closed:
            await self._client.aclose()

    # ──────────────────────────────────────────────────────
    # Public API
    # ──────────────────────────────────────────────────────

    async def search(
        self,
        query: str,
        db: AsyncSession,
        language: str = "tr",
        max_results: int = 20,
    ) -> list[Book]:
        """
        Search for books. Strategy:
        1. Check PostgreSQL cache for matching titles/authors
        2. If not enough cached results, fetch from Google Books API
        3. Cache new results in PostgreSQL
        4. Return merged results
        """
        # Step 1: Check cache
        cached = await self._search_cache(query, db)
        if len(cached) >= max_results:
            logger.info(f"Cache hit for '{query}' — {len(cached)} results")
            return cached[:max_results]

        # Step 2: Fetch from Google Books
        api_results = await self._search_google_books(query, language, max_results)

        # Step 2.5: Fallback to Open Library if Google returns nothing (e.g., 429 Rate Limit)
        if not api_results:
            logger.info(f"Google Books returned empty for '{query}'. Falling back to Open Library.")
            api_results = await self._search_open_library(query, max_results)

        # Step 3: Cache in PostgreSQL (skip duplicates)
        new_books = []
        for book_data in api_results:
            existing = await self._find_existing(book_data, db)
            if existing:
                # Update with any new data
                await self._update_book_from_data(existing, book_data, db)
                new_books.append(existing)
            else:
                book = self._create_book_from_data(book_data)
                db.add(book)
                new_books.append(book)

        if new_books:
            await db.commit()
            logger.info(f"Cached {len(new_books)} books for '{query}'")

        # Merge cached + new, deduplicate
        all_books = {b.id: b for b in cached}
        for b in new_books:
            all_books[b.id] = b

        return list(all_books.values())[:max_results]

    async def get_by_isbn(self, isbn: str, db: AsyncSession) -> Book | None:
        """
        Get a specific book by ISBN.
        1. Check PostgreSQL cache
        2. Try Google Books API
        3. Fallback to Open Library API
        """
        # Cache check
        result = await db.execute(
            select(Book).where(
                or_(Book.isbn == isbn, Book.isbn_13 == isbn)
            )
        )
        cached = result.scalars().first()
        if cached and self._is_cache_fresh(cached):
            return cached

        # Google Books by ISBN
        google_data = await self._search_google_books(f"isbn:{isbn}", max_results=1)
        if google_data:
            if cached:
                await self._update_book_from_data(cached, google_data[0], db)
                await db.commit()
                return cached
            book = self._create_book_from_data(google_data[0])
            db.add(book)
            await db.commit()
            return book

        # Open Library fallback
        ol_data = await self._fetch_open_library_isbn(isbn)
        if ol_data:
            if cached:
                await self._update_book_from_data(cached, ol_data, db)
                await db.commit()
                return cached
            book = self._create_book_from_data(ol_data)
            db.add(book)
            await db.commit()
            return book

        return cached

    async def enrich_book(self, book: Book, db: AsyncSession) -> Book:
        """
        Enrich an existing book with data from Open Library.
        Useful for filling missing ISBN, page count, or cover.
        """
        if not book.isbn and not book.isbn_13:
            # Try to find ISBN via Open Library search
            results = await self._search_open_library(f"{book.title} {book.author}", max_results=1)
            if results:
                data = results[0]
                if not book.isbn and data.get("isbn"):
                    book.isbn = data["isbn"]
                if not book.isbn_13 and data.get("isbn_13"):
                    book.isbn_13 = data["isbn_13"]
                if not book.cover_url and data.get("cover_url"):
                    book.cover_url = data["cover_url"]
                if not book.page_count and data.get("page_count"):
                    book.page_count = data["page_count"]
                if not book.open_library_key and data.get("open_library_key"):
                    book.open_library_key = data["open_library_key"]

                book.last_fetched = datetime.now(timezone.utc)
                await db.commit()

        return book

    # ──────────────────────────────────────────────────────
    # Google Books API
    # ──────────────────────────────────────────────────────

    async def _search_google_books(
        self,
        query: str,
        language: str = "tr",
        max_results: int = 20,
    ) -> list[dict]:
        """Search Google Books API and normalize results."""
        try:
            params = {
                "q": query,
                "maxResults": min(max_results, 40),
                "langRestrict": language,
                "printType": "books",
                "orderBy": "relevance",
            }
            # Add API key if available (increases daily quota from ~100 to 1,000)
            if settings.GOOGLE_BOOKS_API_KEY:
                params["key"] = settings.GOOGLE_BOOKS_API_KEY
            resp = await self.client.get(GOOGLE_BOOKS_API, params=params)
            resp.raise_for_status()
            data = resp.json()

            if data.get("totalItems", 0) == 0:
                # Retry without language restriction
                params.pop("langRestrict", None)
                resp = await self.client.get(GOOGLE_BOOKS_API, params=params)
                resp.raise_for_status()
                data = resp.json()

            results = []
            for item in data.get("items", []):
                normalized = self._normalize_google_book(item)
                if normalized:
                    results.append(normalized)

            return results

        except Exception as e:
            logger.warning(f"Google Books API error: {e}")
            return []

    def _normalize_google_book(self, item: dict) -> dict | None:
        """Normalize a Google Books API volume to our format."""
        info = item.get("volumeInfo", {})
        title = info.get("title")
        if not title:
            return None

        authors = info.get("authors", [])
        author = ", ".join(authors) if authors else "Bilinmeyen Yazar"

        # Extract ISBNs
        isbn_10 = None
        isbn_13 = None
        for identifier in info.get("industryIdentifiers", []):
            if identifier["type"] == "ISBN_13":
                isbn_13 = identifier["identifier"]
            elif identifier["type"] == "ISBN_10":
                isbn_10 = identifier["identifier"]

        categories = info.get("categories", [])
        cover_url = _get_best_cover_url(info.get("imageLinks"), isbn_13 or isbn_10)

        # Published year extraction
        published_date = info.get("publishedDate", "")
        try:
            published_year = int(published_date[:4]) if published_date else 0
        except (ValueError, IndexError):
            published_year = 0

        return {
            "title": title,
            "author": author,
            "genre": _classify_genre(categories),
            "description": info.get("description", f"{title} — {author} tarafından yazılmış bir eser."),
            "cover_url": cover_url,
            "isbn": isbn_10,
            "isbn_13": isbn_13,
            "page_count": info.get("pageCount", 0) or 0,
            "published_year": published_year,
            "rating": info.get("averageRating", 0.0) or 0.0,
            "rating_count": info.get("ratingsCount", 0) or 0,
            "language": info.get("language", "tr"),
            "source": "google_books",
            "google_books_id": item.get("id"),
            "open_library_key": None,
        }

    # ──────────────────────────────────────────────────────
    # Open Library API (fallback)
    # ──────────────────────────────────────────────────────

    async def _search_open_library(self, query: str, max_results: int = 5) -> list[dict]:
        """Search Open Library and normalize results."""
        try:
            params = {"q": query, "limit": max_results, "fields": "key,title,author_name,isbn,number_of_pages_median,first_publish_year,cover_i,subject,language"}
            resp = await self.client.get(OPEN_LIBRARY_SEARCH, params=params)
            resp.raise_for_status()
            data = resp.json()

            results = []
            for doc in data.get("docs", []):
                normalized = self._normalize_open_library_doc(doc)
                if normalized:
                    results.append(normalized)

            return results

        except Exception as e:
            logger.warning(f"Open Library search error: {e}")
            return []

    async def _fetch_open_library_isbn(self, isbn: str) -> dict | None:
        """Fetch a specific book from Open Library by ISBN."""
        try:
            resp = await self.client.get(
                f"{OPEN_LIBRARY_ISBN}/{isbn}.json",
                follow_redirects=True,
            )
            if resp.status_code != 200:
                return None

            data = resp.json()
            title = data.get("title", "")
            if not title:
                return None

            # Get cover
            cover_url = None
            covers = data.get("covers", [])
            if covers:
                cover_url = f"https://covers.openlibrary.org/b/id/{covers[0]}-L.jpg?default=false"
            else:
                cover_url = f"{OPEN_LIBRARY_COVERS}/isbn/{isbn}-L.jpg?default=false"

            return {
                "title": title,
                "author": "Bilinmeyen Yazar",  # ISBN endpoint doesn't always include author
                "genre": "fiction",
                "description": data.get("description", {}).get("value", f"{title}") if isinstance(data.get("description"), dict) else data.get("description", title),
                "cover_url": cover_url,
                "isbn": isbn if len(isbn) == 10 else None,
                "isbn_13": isbn if len(isbn) == 13 else None,
                "page_count": data.get("number_of_pages", 0) or 0,
                "published_year": 0,
                "rating": 0.0,
                "rating_count": 0,
                "language": "tr",
                "source": "open_library",
                "google_books_id": None,
                "open_library_key": data.get("key"),
            }

        except Exception as e:
            logger.warning(f"Open Library ISBN lookup error: {e}")
            return None

    def _normalize_open_library_doc(self, doc: dict) -> dict | None:
        """Normalize an Open Library search result."""
        title = doc.get("title")
        if not title:
            return None

        authors = doc.get("author_name", [])
        author = ", ".join(authors) if authors else "Bilinmeyen Yazar"

        isbns = doc.get("isbn", [])
        isbn_13 = next((i for i in isbns if len(i) == 13), None)
        isbn_10 = next((i for i in isbns if len(i) == 10), None)

        # Cover from cover_i ID
        cover_url = None
        cover_id = doc.get("cover_i")
        if cover_id:
            cover_url = f"https://covers.openlibrary.org/b/id/{cover_id}-L.jpg?default=false"
        elif isbn_13:
            cover_url = f"{OPEN_LIBRARY_COVERS}/isbn/{isbn_13}-L.jpg?default=false"

        # Genre from subjects
        subjects = doc.get("subject", [])
        genre = "fiction"
        for subj in subjects[:5]:
            normalized = subj.lower()
            for key, g in GOOGLE_CATEGORY_TO_GENRE.items():
                if key in normalized:
                    genre = g
                    break

        return {
            "title": title,
            "author": author,
            "genre": genre,
            "description": f"{title} — {author} tarafından yazılmış bir eser.",
            "cover_url": cover_url,
            "isbn": isbn_10,
            "isbn_13": isbn_13,
            "page_count": doc.get("number_of_pages_median", 0) or 0,
            "published_year": doc.get("first_publish_year", 0) or 0,
            "rating": 0.0,
            "rating_count": 0,
            "language": (doc.get("language", ["tr"]) or ["tr"])[0] if isinstance(doc.get("language"), list) else "tr",
            "source": "open_library",
            "google_books_id": None,
            "open_library_key": doc.get("key"),
        }

    # ──────────────────────────────────────────────────────
    # PostgreSQL Cache
    # ──────────────────────────────────────────────────────

    async def _search_cache(self, query: str, db: AsyncSession) -> list[Book]:
        """Search for books already cached in PostgreSQL."""
        search_filter = or_(
            Book.title.ilike(f"%{query}%"),
            Book.author.ilike(f"%{query}%"),
            Book.isbn.ilike(f"%{query}%"),
            Book.isbn_13.ilike(f"%{query}%"),
        )
        result = await db.execute(
            select(Book).where(search_filter).limit(50)
        )
        return list(result.scalars().all())

    async def _find_existing(self, data: dict, db: AsyncSession) -> Book | None:
        """Check if a book already exists by google_books_id, ISBN, or title+author."""
        conditions = []

        if data.get("google_books_id"):
            conditions.append(Book.google_books_id == data["google_books_id"])
        if data.get("open_library_key"):
            conditions.append(Book.open_library_key == data["open_library_key"])
        if data.get("isbn_13"):
            conditions.append(Book.isbn_13 == data["isbn_13"])
        if data.get("isbn"):
            conditions.append(Book.isbn == data["isbn"])

        if conditions:
            result = await db.execute(select(Book).where(or_(*conditions)))
            found = result.scalars().first()
            if found:
                return found

        # Last resort: exact title + author match
        result = await db.execute(
            select(Book).where(
                Book.title == data["title"],
                Book.author == data["author"],
            )
        )
        return result.scalars().first()

    def _is_cache_fresh(self, book: Book) -> bool:
        """Check if cached data is still within TTL."""
        if not book.last_fetched:
            return False
        return datetime.now(timezone.utc) - book.last_fetched < CACHE_TTL

    def _create_book_from_data(self, data: dict) -> Book:
        """Create a new Book model from normalized API data."""
        return Book(
            id=str(uuid.uuid4()),
            title=data["title"],
            author=data["author"],
            genre=data["genre"],
            description=data["description"],
            cover_url=data.get("cover_url"),
            isbn=data.get("isbn"),
            isbn_13=data.get("isbn_13"),
            page_count=data.get("page_count", 0),
            published_year=data.get("published_year", 0),
            rating=data.get("rating", 0.0),
            rating_count=data.get("rating_count", 0),
            language=data.get("language", "tr"),
            source=data.get("source", "manual"),
            google_books_id=data.get("google_books_id"),
            open_library_key=data.get("open_library_key"),
            last_fetched=datetime.now(timezone.utc),
        )

    async def _update_book_from_data(self, book: Book, data: dict, db: AsyncSession):
        """Update an existing book with richer data from external APIs."""
        # Only update empty fields — don't overwrite manual edits
        if not book.cover_url and data.get("cover_url"):
            book.cover_url = data["cover_url"]
        if not book.description or book.description == book.title:
            book.description = data.get("description", book.description)
        if not book.isbn and data.get("isbn"):
            book.isbn = data["isbn"]
        if not book.isbn_13 and data.get("isbn_13"):
            book.isbn_13 = data["isbn_13"]
        if not book.page_count and data.get("page_count"):
            book.page_count = data["page_count"]
        if not book.google_books_id and data.get("google_books_id"):
            book.google_books_id = data["google_books_id"]
        if not book.open_library_key and data.get("open_library_key"):
            book.open_library_key = data["open_library_key"]
        if not book.rating and data.get("rating"):
            book.rating = data["rating"]
        if not book.rating_count and data.get("rating_count"):
            book.rating_count = data["rating_count"]
        if not book.source or book.source == "manual":
            book.source = data.get("source", book.source)

        book.last_fetched = datetime.now(timezone.utc)


# Singleton instance
book_fetch_service = BookFetchService()

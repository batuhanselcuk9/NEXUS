import asyncio
import asyncpg

async def main():
    conn = await asyncpg.connect('postgresql://nexus_user:nexus_secret_2024@localhost:5433/nexusreads')
    await conn.execute("UPDATE book SET cover_url = NULL WHERE title ILIKE '%Harry Potter ve ölüm%' OR title ILIKE 'İstanbul' OR title ILIKE 'Nineteen Eighty-Four'")
    await conn.close()

if __name__ == '__main__':
    asyncio.run(main())

import asyncio
import asyncpg

async def main():
    conn = await asyncpg.connect('postgresql://nexus_user:nexus_secret_2024@localhost:5433/nexusreads')
    await conn.execute("UPDATE book SET cover_url = NULL WHERE cover_url LIKE '%covers.openlibrary.org%'")
    await conn.close()

if __name__ == '__main__':
    asyncio.run(main())

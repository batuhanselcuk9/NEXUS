import asyncio
import asyncpg

async def main():
    conn = await asyncpg.connect('postgresql://nexus_user:nexus_secret_2024@localhost:5433/nexusreads')
    rows = await conn.fetch("SELECT title, cover_url FROM book WHERE cover_url IS NOT NULL LIMIT 20")
    for r in rows:
        print(f"{r['title']} => {r['cover_url']}")
    await conn.close()

if __name__ == '__main__':
    asyncio.run(main())

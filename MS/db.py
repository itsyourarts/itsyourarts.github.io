import time
import aiosqlite
from config import DB_PATH

SCHEMA = """
CREATE TABLE IF NOT EXISTS movies(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE,
    title TEXT NOT NULL,
    poster TEXT,
    page_url TEXT NOT NULL,
    created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS files(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    movie_id INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    quality TEXT,
    size TEXT,
    kind TEXT,
    hubdrive_url TEXT UNIQUE
);
CREATE TABLE IF NOT EXISTS links(
    file_id INTEGER PRIMARY KEY REFERENCES files(id) ON DELETE CASCADE,
    payload TEXT NOT NULL,
    resolved_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_movies_created ON movies(created_at DESC);
"""

async def init():
    async with aiosqlite.connect(DB_PATH) as db:
        await db.executescript(SCHEMA)
        await db.commit()

async def upsert_movie(slug, title, poster, page_url) -> int:
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "INSERT INTO movies(slug,title,poster,page_url,created_at) VALUES(?,?,?,?,?) "
            "ON CONFLICT(slug) DO UPDATE SET title=excluded.title, poster=COALESCE(excluded.poster,poster)",
            (slug, title, poster, page_url, int(time.time())),
        )
        await db.commit()
        cur = await db.execute("SELECT id FROM movies WHERE slug=?", (slug,))
        return (await cur.fetchone())[0]

async def add_file(movie_id, quality, size, kind, url):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "INSERT OR IGNORE INTO files(movie_id,quality,size,kind,hubdrive_url) VALUES(?,?,?,?,?)",
            (movie_id, quality, size, kind, url),
        )
        await db.commit()

async def latest_movies(limit=10, offset=0):
    async with aiosqlite.connect(DB_PATH) as db:
        cur = await db.execute(
            "SELECT id,title,poster FROM movies ORDER BY created_at DESC LIMIT ? OFFSET ?",
            (limit, offset),
        )
        return await cur.fetchall()

async def search_movies(q, limit=20):
    async with aiosqlite.connect(DB_PATH) as db:
        cur = await db.execute(
            "SELECT id,title,poster FROM movies WHERE title LIKE ? ORDER BY created_at DESC LIMIT ?",
            (f"%{q}%", limit),
        )
        return await cur.fetchall()

async def get_movie(movie_id):
    async with aiosqlite.connect(DB_PATH) as db:
        cur = await db.execute("SELECT id,title,poster,page_url FROM movies WHERE id=?", (movie_id,))
        return await cur.fetchone()

async def get_files(movie_id):
    async with aiosqlite.connect(DB_PATH) as db:
        cur = await db.execute(
            "SELECT id,quality,size,kind,hubdrive_url FROM files WHERE movie_id=? ORDER BY quality DESC",
            (movie_id,),
        )
        return await cur.fetchall()

async def get_file(file_id):
    async with aiosqlite.connect(DB_PATH) as db:
        cur = await db.execute(
            "SELECT f.id,f.quality,f.size,f.hubdrive_url,m.title FROM files f "
            "JOIN movies m ON m.id=f.movie_id WHERE f.id=?", (file_id,)
        )
        return await cur.fetchone()

async def cached_links(file_id, max_age=6 * 3600):
    async with aiosqlite.connect(DB_PATH) as db:
        cur = await db.execute("SELECT payload,resolved_at FROM links WHERE file_id=?", (file_id,))
        row = await cur.fetchone()
    if row and time.time() - row[1] < max_age:
        return row[0]
    return None

async def save_links(file_id, payload):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "INSERT INTO links(file_id,payload,resolved_at) VALUES(?,?,?) "
            "ON CONFLICT(file_id) DO UPDATE SET payload=excluded.payload, resolved_at=excluded.resolved_at",
            (file_id, payload, int(time.time())),
        )
        await db.commit()

async def movie_count():
    async with aiosqlite.connect(DB_PATH) as db:
        cur = await db.execute("SELECT COUNT(*) FROM movies")
        return (await cur.fetchone())[0]

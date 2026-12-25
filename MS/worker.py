import logging
from aiogram import Bot
from http import make_client
import db, scraper
from config import ADMIN_CHANNEL

log = logging.getLogger(__name__)


async def sync_once(bot: Bot):
    async with make_client() as client:
        base = await scraper.pick_domain(client)
        posts = await scraper.list_posts(client, base, pages=3)
        log.info("%s posts mile", len(posts))

        for url, (title, poster) in posts.items():
            try:
                parsed = await scraper.parse_post(client, url)
            except Exception as e:
                log.warning("parse fail %s: %s", url, e)
                continue
            if not parsed:
                continue
            title2, poster2, files = parsed
            if not files:
                continue
            slug = url.rstrip("/").rsplit("/", 1)[-1]
            movie_id = await db.upsert_movie(slug, title2, poster2 or poster, url)
            for f in sorted(files, key=scraper.sort_key):
                await db.add_file(movie_id, *f)

            if ADMIN_CHANNEL:
                try:
                    await bot.send_photo(ADMIN_CHANNEL, poster2 or poster, caption=title2)
                except Exception:
                    pass

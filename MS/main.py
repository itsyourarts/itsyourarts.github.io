import asyncio, logging
from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from apscheduler.schedulers.asyncio import AsyncIOScheduler
import db, bot as botmod
from config import BOT_TOKEN, FETCH_INTERVAL_MIN
from worker import sync_once

logging.basicConfig(level=logging.INFO)


async def main():
    await db.init()
    bot = Bot(BOT_TOKEN, default=DefaultBotProperties(parse_mode=ParseMode.HTML))
    dp = Dispatcher()
    dp.include_router(botmod.router)

    scheduler = AsyncIOScheduler()
    scheduler.add_job(sync_once, "interval", minutes=FETCH_INTERVAL_MIN, args=[bot])
    scheduler.start()
    asyncio.create_task(sync_once(bot))

    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())

import html
import asyncio
from aiogram import Bot, Dispatcher, Router, F
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.filters import Command, CommandStart
from aiogram.types import (Message, CallbackQuery, InlineKeyboardMarkup,
                           InlineKeyboardButton)
import db
from config import BOT_TOKEN, ADMIN_IDS
from http import make_client
import resolver

router = Router()
PAGE_SIZE = 10


def movie_kb(rows, offset=0):
    kb = [[InlineKeyboardButton(text=f"🎬 {r[1][:52]}", callback_data=f"m:{r[0]}")] for r in rows]
    nav = []
    if offset > 0:
        nav.append(InlineKeyboardButton(text="⬅️ Prev", callback_data=f"p:{max(0, offset - PAGE_SIZE)}"))
    nav.append(InlineKeyboardButton(text="➡️ Next", callback_data=f"p:{offset + PAGE_SIZE}"))
    kb.append(nav)
    return InlineKeyboardMarkup(inline_keyboard=kb)


async def show_list(msg: Message, offset=0):
    rows = await db.latest_movies(PAGE_SIZE, offset)
    if not rows:
        await msg.answer("Abhi DB khaali hai. Thodi der me auto-fetch bhar dega.")
        return
    await msg.answer(f"<b>Latest ({offset + 1}–{offset + len(rows)})</b>\nKisi pe tap karo:",
                     reply_markup=movie_kb(rows, offset))


@router.message(CommandStart())
async def start(m: Message):
    await m.answer("Movie ka naam bhejo search ke liye, ya /latest dabao.")
    await show_list(m)


@router.message(Command("latest"))
async def latest(m: Message):
    await show_list(m)


@router.callback_query(F.data.startswith("p:"))
async def page(cb: CallbackQuery):
    await cb.message.edit_reply_markup(reply_markup=None)
    await show_list(cb.message, int(cb.data[2:]))
    await cb.answer()


@router.message(F.text & ~F.text.startswith("/"))
async def search(m: Message):
    rows = await db.search_movies(m.text.strip())
    if not rows:
        await m.answer("Kuch nahi mila.")
        return
    kb = [[InlineKeyboardButton(text=f"🎬 {r[1][:52]}", callback_data=f"m:{r[0]}")] for r in rows[:20]]
    await m.answer(f"<b>{len(rows)} result</b>", reply_markup=InlineKeyboardMarkup(inline_keyboard=kb))


@router.callback_query(F.data.startswith("m:"))
async def movie(cb: CallbackQuery):
    movie_id = int(cb.data[2:])
    row = await db.get_movie(movie_id)
    if not row:
        return await cb.answer("Gaya.")
    _, title, poster, page_url = row
    files = await db.get_files(movie_id)
    if not files:
        return await cb.answer("Links nahi mile.")

    kb = [[InlineKeyboardButton(text=f"⬇️ {f[1]} {('· ' + f[2]) if f[2] else ''}".strip(),
                                callback_data=f"q:{f[0]}")] for f in files]
    kb.append([InlineKeyboardButton(text="🔗 Source page", url=page_url)])
    cap = f"<b>{html.escape(title)}</b>\n\nQuality chuno — direct link milega."
    markup = InlineKeyboardMarkup(inline_keyboard=kb)

    if poster:
        await cb.message.answer_photo(poster, caption=cap, reply_markup=markup)
    else:
        await cb.message.answer(cap, reply_markup=markup)
    await cb.answer()


@router.callback_query(F.data.startswith("q:"))
async def quality(cb: CallbackQuery):
    file_id = int(cb.data[2:])
    row = await db.get_file(file_id)
    if not row:
        return await cb.answer("Gaya.")
    _, quality, size, hubdrive_url, title = row
    await cb.answer("Link ban raha hai…")

    payload = await db.cached_links(file_id)
    if not payload:
        async with make_client() as client:
            try:
                links = await resolver.resolve(client, hubdrive_url)
            except Exception:
                links = []
        if not links:
            await cb.message.answer("Link resolve nahi hua. Source page se try karo.")
            return
        payload = "\n".join(f"{label}\t{url}" for label, url in links)
        await db.save_links(file_id, payload)

    entries = [line.split("\t", 1) for line in payload.split("\n") if "\t" in line]
    text = f"<b>{html.escape(title)}</b>\n{quality} {('· ' + size) if size else ''}\n"
    for label, url in entries:
        text += f"\n<b>{html.escape(label)}</b>\n<code>{html.escape(url)}</code>"

    short = [(l, u) for l, u in entries if len(u) < 60]
    kb = InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text=l, url=u)] for l, u in short]) if short else None
    await cb.message.answer(text, reply_markup=kb, disable_web_page_preview=True)


@router.message(Command("stats"))
async def stats(m: Message):
    if m.from_user.id not in ADMIN_IDS:
        return
    await m.answer(f"Movies: {await db.movie_count()}")

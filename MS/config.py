import os
from dotenv import load_dotenv

load_dotenv()

BOT_TOKEN = os.environ["BOT_TOKEN"]
ADMIN_IDS = {int(x) for x in os.getenv("ADMIN_IDS", "").split(",") if x.strip()}
ADMIN_CHANNEL = os.getenv("ADMIN_CHANNEL") or None
FETCH_INTERVAL_MIN = int(os.getenv("FETCH_INTERVAL_MIN", "15"))
MAX_PAGES = int(os.getenv("MAX_PAGES", "3"))
PROXY = os.getenv("PROXY") or None

# domain rotate hota rehta hai — ek se zyada rakho, code khud try karega
SITES = [
    "https://new19.hdhub4u.cl",
    "https://hdhub4u.eat",
    "https://hdhub4u.tv",
]

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

DB_PATH = "bot.db"

SKIP_SEGMENTS = {
    "category", "page", "how-to-download", "tag", "author", "feed",
    "wp-json", "wp-content", "wp-admin", "sitemap.xml", "contact-us",
    "dmca", "privacy-policy", "about",
}

QUALITY_ORDER = ["4K", "2160p", "1440p", "2K", "1080p", "720p", "480p", "360p"]

SERVER_PRIORITY = ["FSL", "Pixel", "Gofile", "Buzz", "MGT", "HubCloud", "R2"]

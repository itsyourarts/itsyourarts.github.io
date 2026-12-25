import re
import html as htmllib
from urllib.parse import urljoin, urlparse
from bs4 import BeautifulSoup
from config import SITES, SKIP_SEGMENTS, QUALITY_ORDER

QUALITY_RE = re.compile(r"(2160p|1440p|1080p|720p|480p|360p|4K|2K)", re.I)
SIZE_RE = re.compile(r"([\d.]+\s*(?:GB|MB))", re.I)
FILE_HOST_RE = re.compile(r"hubdrive\.(?:blog|wiki|xyz)/file/(\d+)", re.I)
PACK_HOST_RE = re.compile(r"hubdrive\.(?:blog|wiki|xyz)/packs/([a-z0-9]+)", re.I)


async def pick_domain(client):
    for base in SITES:
        try:
            r = await client.get(base, timeout=15)
            if r.status_code == 200 and len(r.text) > 5000:
                return base
        except Exception:
            continue
    return SITES[0]


def _is_post(url, base):
    p = urlparse(url)
    if p.netloc and urlparse(base).netloc not in p.netloc:
        return False
    parts = [x for x in p.path.split("/") if x]
    if len(parts) != 1:
        return False
    if parts[0] in SKIP_SEGMENTS or parts[0].startswith("wp-"):
        return False
    return len(parts[0]) > 8


async def list_posts(client, base, pages=3):
    """REST API pehle, HTML fallback."""
    out = {}
    for page in range(1, pages + 1):
        try:
            r = await client.get(
                f"{base}/wp-json/wp/v2/posts",
                params={"per_page": 100, "page": page, "_embed": "wp:featuredmedia"},
            )
            if r.status_code != 200:
                break
            for post in r.json():
                link = post.get("link")
                if not link or not _is_post(link, base):
                    continue
                title = htmllib.unescape(re.sub("<[^>]+>", "", post["title"]["rendered"])).strip()
                poster = None
                try:
                    poster = post["_embedded"]["wp:featuredmedia"][0]["source_url"]
                except (KeyError, IndexError):
                    pass
                out[link] = (title, poster)
            if len(r.json()) < 100:
                break
        except Exception:
            break

    if out:
        return out

    for page in range(1, pages + 1):
        url = base if page == 1 else f"{base}/page/{page}/"
        try:
            r = await client.get(url)
            if r.status_code != 200:
                break
        except Exception:
            break
        soup = BeautifulSoup(r.text, "html.parser")
        for a in soup.find_all("a", href=True):
            link = urljoin(base, a["href"])
            if not _is_post(link, base):
                continue
            img = a.find("img") or a.parent.find("img") if a.parent else None
            poster = None
            if img:
                poster = img.get("src") or img.get("data-src")
            title = (a.get("title") or a.get_text(" ", strip=True) or
                     (img.get("alt") if img else None) or link.rsplit("/", 2)[-2])
            out[link] = (title.strip(), poster)
    return out


async def parse_post(client, url):
    """(title, poster, [(quality, size, kind, link)])"""
    r = await client.get(url)
    if r.status_code != 200:
        return None
    soup = BeautifulSoup(r.text, "html.parser")

    title = None
    og = soup.find("meta", property="og:title")
    if og:
        title = og.get("content")
    if not title and soup.title:
        title = soup.title.get_text()
    title = htmllib.unescape(title or "").strip()
    if not title:
        return None

    poster = None
    for sel in [("meta", {"property": "og:image"}), ("meta", {"name": "twitter:image"})]:
        tag = soup.find(sel[0], sel[1])
        if tag and tag.get("content"):
            poster = tag["content"]
            break
    if not poster:
        img = soup.find("img", src=re.compile(r"image\.tmdb\.org"))
        poster = img["src"] if img else None

    files = []
    for a in soup.find_all("a", href=True):
        href = a["href"]
        kind = None
        if FILE_HOST_RE.search(href):
            kind = "file"
        elif PACK_HOST_RE.search(href):
            kind = "pack"
        else:
            continue
        text = a.get_text(" ", strip=True)
        q = QUALITY_RE.search(text) or QUALITY_RE.search(href)
        s = SIZE_RE.search(text)
        quality = (q.group(1).upper().replace("K", "K") if q else "N/A")
        quality = {"2160P": "4K"}.get(quality, quality)
        files.append((quality, s.group(1).upper().replace(" ", "") if s else "", kind, href))

    uniq = {}
    for f in files:
        uniq[f[3]] = f
    return title, poster, list(uniq.values())


def sort_key(f):
    q = f[0].upper()
    for i, name in enumerate(QUALITY_ORDER):
        if name.upper() in q:
            return (i, f[1])
    return (99, f[1])

import re

BOX_RE = re.compile(r"https?://hubcloud\.[a-z]+/box/([A-Za-z0-9]+)")
TOKEN_RE = re.compile(r"[?&]t=([0-9a-fA-F]{8,})")
DL_RE = re.compile(
    r'href="(https?://[^"]+)"[^>]*>\s*(?:<[^>]+>\s*)*Download\s*\[?\s*([^\]<]+?)\s*\]?\s*<',
    re.I,
)
from config import SERVER_PRIORITY


async def resolve(client, hubdrive_url):
    r = await client.get(hubdrive_url)
    m = BOX_RE.search(r.text)
    if not m:
        return []
    box_url, box_id = m.group(0), m.group(1)

    page = await client.get(box_url)
    token = TOKEN_RE.search(page.text)
    target = f"{box_url}?t={token.group(1)}" if token else box_url
    page2 = await client.get(target)

    found = []
    for href, label in DL_RE.findall(page2.text):
        if "pixeldrain" in href and "/u/" in href:
            continue  # folder link, per-file nahi
        found.append((label.strip(), href))
    if not found:
        for href in re.findall(r'href="(https?://[^"]+)"', page2.text):
            if any(x in href for x in ("gofile.io", "pixeldrain.dev/u", "fuckingfast",
                                       "transfer.it", "cloudflarestorage", "hubcdn", "r2.dev")):
                found.append(("Server", href))

    def rank(item):
        label = item[0].lower()
        for i, name in enumerate(SERVER_PRIORITY):
            if name.lower() in label:
                return i
        return 99

    found.sort(key=rank)
    return found

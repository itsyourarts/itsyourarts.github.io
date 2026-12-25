import httpx
from config import UA, PROXY

def make_client() -> httpx.AsyncClient:
    return httpx.AsyncClient(
        headers={
            "User-Agent": UA,
            "Accept-Language": "en-US,en;q=0.9",
            "Referer": "https://hdhub4u.eat/",
        },
        timeout=httpx.Timeout(30.0, connect=15.0),
        follow_redirects=True,
        http2=True,
        proxy=PROXY,
    )
